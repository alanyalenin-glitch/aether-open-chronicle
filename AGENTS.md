<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep navigation search and activity derivation in browser-safe helpers; search only public profile fields to avoid exposing registration details.
- Use shared navigation dialogs in AppShell and local sample audio in the music page; these controls work without external services.
- Keep public group browsing in `grupos.tsx` and isolate the selected room in `GroupChat.tsx`; retain backend-backed membership while chat-only interactions stay local until durable group messaging is added.
- Keep `/` as the public feed entry and `/auth` as the dedicated sign-in/registration route, so browsing Luna never requires an account.
