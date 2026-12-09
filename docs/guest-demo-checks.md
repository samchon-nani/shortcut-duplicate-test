# Guest demo: checks after going live

Do these after running `0004_guest_demo.sql`, turning on anonymous sign-ins, setting the Vercel settings and deploying.

1. Open a private (Incognito) window and go to `https://shortcut-duplicate-test.vercel.app/demo`.
   - You land on Boards with exactly three boards: Start here, Client website launch, Mobile app bug fixes.
   - None of your real boards are listed.
   - The guest banner shows at the top.
2. Open "Client website launch". Drag a card, open a card, add a note. All of it saves after a refresh.
3. Go to `/admin` in the same window. You are sent back to Boards.
4. Refresh `/demo`. You still have only three sample boards (no second copy).
5. Create boards until you have 10. The 11th fails with an error message.
6. In your normal window (logged in as you): your boards list shows no guest boards, and the Admin user list shows no guests.
7. Next day: the guest from step 1 is gone (the private window is sent to the login page, which offers "Try the demo").
