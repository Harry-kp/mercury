# CLAUDE.md

Mercury is a native Rust + egui API client. Requests are plain JSON files in a folder the user opens; environments are `.env` files. Product rule: **say no by default** — no accounts, cloud, telemetry, plugins or settings screens. Small, boring, fast. The shortest correct diff wins.

## Commands (CI runs the last three, with `--locked`)
- Run: `MERCURY_HOME=$(mktemp -d) cargo run` (isolated app data; plain `cargo run` uses your real `~/.mercury`)
- One test / module: `cargo test kv::` · `cargo test smoke`
- After touching TLS: `cargo test -- --ignored` (a real HTTPS handshake; needs the network)
- `cargo fmt --check`
- `cargo clippy --all-targets -- -D warnings`
- `cargo test`
- CI also builds `--profile dist` (what users download) on Linux and fails over `BUDGET_KIB` in `ci.yml`. Small is a feature: justify any raise in the PR.
- Docs site: `cd website && npm ci && npm run build` (fails on broken links)

## Where code lives (flat, by domain)
- `src/model.rs` types + on-disk formats · `kv.rs` header/param/Authorization text · `vars.rs` `.env` + `{{var}}`
- `http.rs` send + classify + format · `curl.rs` paste/copy cURL · `import.rs` Postman/Insomnia
- `storage.rs` `~/.mercury/*.json` · `workspace.rs` folder scan, file ops, watcher
- `ui/app.rs` state, frame loop, dialogs, `Action`/`SHORTCUTS` · `ui/{sidebar,editor,response}.rs` panels
- `ui/palette.rs` the ⌘K command palette · `ui/widgets.rs` shared widgets + highlighters
- `ui/theme.rs` the two palettes, scales, fonts, egui style · `ui/icon.rs` vector icon geometry
- Tests sit in `#[cfg(test)] mod tests` beside the code; UI flows in `src/ui/smoke_test.rs`.

## Single sources of truth (grep before writing a helper)
- Parse header/param/auth text only through `kv.rs`; variables only through `vars.rs`.
- `headers_text` is the truth for headers, auth AND body type: the Auth tab is a view over the `Authorization` line, the body type picker a view over `Content-Type`. Both go through `kv::{header_value, set_header}`.
- Timestamps: `storage::now()`. Truncating user text: `widgets::truncate` (never `&s[..n]`: it panics on UTF-8).
- Colors, spacing, radii, type sizes: `theme.rs`. Read a color with `theme()`, never a literal — both palettes must stay in sync. Every text color must clear WCAG AA (4.5:1) on every surface it lands on and the three text tiers must stay a step apart; `theme::tests` measures both, in both palettes.
- Icons: `icon.rs`. No emoji anywhere: they render differently on every OS and can't be recolored.
- Buttons, rows, inputs, badges, modals: `widgets.rs` (`row`, `icon_button`, `button(ui, Button::Primary, …)`, `accent_link`, `text_input`, `tab_button`, `menu_item`, `key_combo`, `modal`, `modal_scroll`, `input_modal`, `confirm_modal`). A control painted by hand needs two things egui gives its own widgets for free: `response.widget_info(…)` so it has a name in the accessibility tree, and `widgets::focus_ring` so Tab is visible.
- Commands: the `Action` enum in `ui/app.rs`, run through `MercuryApp::run`. A new command added there (and to `COMMANDS` in `palette.rs`) shows up in the palette; a menu row for it is `self.action_item(ui, action)`, which takes the palette's name, icon and shortcut; add it to `SHORTCUTS` too only if it deserves a key.
- Background work: `MercuryApp::spawn` returns an `Event`; never block the UI thread on I/O or the network.
- Errors: `Result<T, String>` carrying the real cause; show them with `self.notify(msg, is_error)`.
- Keyboard shortcuts: only the `SHORTCUTS` table in `ui/app.rs`; the help dialog and the palette render it.

## Compatibility contract
`RequestFile`, `AppState` (including `theme` and `current_file`), `HistoryEntry`, `RecentRequest` (and `HttpResponse` inside history) are read back from users' disks. Never rename or remove a field. New fields get `#[serde(default)]`, plus a test that parses the old JSON (see `storage::tests::reads_v0_2_history_format` and `model::tests::app_state_ignores_legacy_fields`).

## Gotchas
- `ctx.input(|i| …)` holds a lock: collect what you need, then act outside the closure (see `handle_keys`).
- Fonts land one frame late: `ctx.set_fonts` only applies at the next `begin_pass`, and laying out semibold text before then panics inside epaint. `theme::ensure_installed` handles this; don't draw Mercury UI on a context that hasn't been through it.
- A clickable row registers its `ui.interact` rect *after* its contents, or the labels inside swallow the click (its background is reserved up front with `painter.add(Shape::Noop)`). The flip side: a button *inside* a row is unreachable — draw it after the row with `widgets::row_action`. Both directions are covered by `widgets::tests::a_row_action_gets_its_own_clicks`.
- Resizable panels draw their own edge separator from `visuals.widgets.noninteractive.bg_stroke`; don't paint a second border next to it.
- A `SidePanel` stores the rect its *contents* occupied, so a widget even one pixel wider than the space it was given makes the panel grow by that much every frame. `egui::Frame` occupies `content + inner_margin + 2 × stroke.width` — subtract `frame.total_margin().sum().x`, never just the margin. `smoke_test` asserts panel widths don't drift.
- A `SidePanel` grows to fit content (up to its `max_width`), so any text in one must wrap (`Label::wrap`, `horizontal_wrapped`) — a long error or an un-wrapped hint silently widens the panel and shifts the whole layout.
- Inside a right-to-left row, a nested `ui.horizontal` reverses its children and a nested `with_layout(left_to_right)` claims all remaining width. Multi-part widgets (`key_combo`, `switch`) allocate their exact size and paint themselves instead.
- `Response::lost_focus` is how a single-line `TextEdit` reports Enter. Anything that re-grabs focus in the same frame (an "auto-focus if nothing is focused" fallback) erases it — check `lost_focus` first.
- Panel widths come from `Layout::{sidebar,response}_{default,max}` and the window width; fixed widths left the editor unusable at the minimum window size.
- `egui_kittest` pointer simulation only lines up at 1 device pixel per point; `with_pixels_per_point(2.0)` makes clicks miss.
- Names the user types are single file names, never paths: `workspace::safe_name` rejects `/`, `..` and a leading dot. Go through `create_request`/`create_folder`/`rename`, never `parent.join(user_input)`.
- A response is only shown if `current_file` still matches what it was sent from (`sent_file`); otherwise it goes to history. Anything that changes the open request must keep that pairing honest.
- Bare-key shortcuts must not fire while typing: check `ctx.wants_keyboard_input()`.
- egui-winit turns any ⌘C (⇧ or not) into `Event::Copy` and never reports the C key, and selected labels answer that event at the end of the frame. ⌘⇧C is taken out of the input at frame start (`take_copy_as_curl`). kittest sends raw keys, so a test that presses ⌘⇧C proves nothing about the real app; push `Event::Copy` with the modifiers in one frame via `harness.input_mut()`.
- Focus requests go through `MercuryApp::focus`, which applies them next frame. Focusing a widget that isn't drawn this frame puts a missing node in the accessibility tree, which accesskit (and kittest) panic on.
- Labels aren't selectable unless they opt in with `.selectable(true)` (response body, headers, errors).
- Don't benchmark frame time in kittest: it always builds the accessibility tree, which costs 10× the frame. Drive `egui::Context::run` + `tessellate` directly with accesskit off.
- History is appended on a background thread; every read-modify-write of it takes `storage::history_lock`.
- TLS is rustls on `ring` (reqwest's `rustls-no-provider`); `http::client` installs the provider. Don't re-enable reqwest's default features: they bring back aws-lc (+1.4 MB).
- `eframe` and `egui_kittest` versions move together; dependabot ignores their minor bumps.
- `eframe` is built without default features, so `wayland` and `x11` are listed by hand. Drop `wayland` and Mercury won't start on a Wayland desktop (winit opens a Wayland window that glutin can't draw into). Tests don't catch it: run the binary on a real Wayland session.
- `smoke_test` sets `MERCURY_HOME` for the whole process, so keep it the only test that touches storage on disk.
- Disabled `# Header` lines are saved in `RequestFile::disabled_headers` and loaded back after the enabled ones (`kv::file_headers_text`). Their order relative to enabled lines isn't kept.
- A gitleaks pre-commit hook may reject credential-looking literals in tests (`-u user:pass`). Build them with `format!`.
- Linux builds need GTK/xcb dev packages (see `.github/workflows/ci.yml`).
- CI uses the latest stable Rust, which rejects float literals passed as `impl Into<f32>` (write `Stroke::new(1.0_f32, …)`). If CI fails on lints you can't reproduce, run `rustup update stable`.

## Keep docs in sync (same PR)
| You changed | Also update |
|---|---|
| `SHORTCUTS` | README "Shortcuts", `website/docs/reference/keyboard-shortcuts.md` (a test fails if the tables drift) |
| Request file / `.env` format | README "File format", `website/docs/reference/file-format.md` |
| Anything user-visible | `CHANGELOG.md` → `[Unreleased]`, plus the matching `website/docs/features/*.md` |

## Working on an issue
Run `/fix-issue <number>`: failing test → root-cause fix → checks → docs → PR → green CI → squash-merge.
Done means: the new test failed before the fix and passes after; fmt, clippy and test are clean; docs are synced; CI is green.

## Distribution
- The macOS `.app` must be a real universal binary and ad-hoc signed (`codesign --force --deep --sign -`). Unsealed, Gatekeeper calls it "damaged" rather than merely unsigned, and the user has no way through. `release.yml` verifies both and fails the release otherwise.
- Mercury is unsigned by Apple/Microsoft on purpose (no paid certificates). Install docs must tell people what their OS will say and how to get past it.
- App data lives in `~/.mercury`. The Homebrew cask's `zap` list must match it.

## Releasing (only when asked)
Bump `version` in `Cargo.toml`, move the CHANGELOG `[Unreleased]` notes under the new version, commit, then `git tag vX.Y.Z && git push origin vX.Y.Z`. cargo-dist (`release.yml`) builds and publishes the installers. The Homebrew cask is updated by hand: copy the SHA256 that the release job prints into `Harry-kp/homebrew-tap/Casks/mercury.rb`.
