# Screen-reader check on real phones

Automated tests (`tests/e2e/accessibility.spec.ts`) check WCAG 2.2 AA rules, heading structure,
field order and what each control is called. They can't tell you whether the pages *feel* right
when you can't see them. This 15-minute check, once per phone before each major release, can.

Use a phone with a USDC test wallet (MetaMask mobile) and a test invoice link.

## Turn the screen reader on

| | iPhone (VoiceOver) | Android (TalkBack) |
|---|---|---|
| On / off | Settings → Accessibility → VoiceOver, or triple-click the side button once set up | Settings → Accessibility → TalkBack, or hold both volume keys 3 s |
| Next / previous item | Swipe right / left | Swipe right / left |
| Activate | Double-tap | Double-tap |
| Jump by headings | Rotor (twist two fingers) → Headings, then swipe down | Swipe down then right → Headings, then swipe down |
| Read from top | Two-finger swipe up | Swipe down then right → Read from top |

Tip: set speech rate low the first time; it's easy to miss things.

## 1. Payment page (`/pay/<invoice>`), the one clients see

- [ ] Swipe through from the top. You hear the language menu, "Invoice from …", the invoice title
      as **heading level 1**, who it's billed to, and its status.
- [ ] With the rotor on **Headings**, you can jump: title → Scope → Milestones → Pay this invoice.
- [ ] The milestones table reads each row as name then amount, and ends with the total.
- [ ] "Connect wallet" is announced as a **button**. Double-tap it; after the wallet returns, you
      hear the balance without having to hunt for it.
- [ ] The amount-due bar at the bottom of the screen doesn't trap you; you can swipe past it.
- [ ] Change the language menu to Français: the page re-reads in French with a French voice.

## 2. Sign in (`/auth`)

- [ ] Order is: Email → Password → Show password → Forgot password? → Sign in.
- [ ] Each field says its name ("Email, text field").
- [ ] Submit with a bad email: the error is **spoken automatically**, and the email field is
      announced as "invalid data".
- [ ] "Sign in" / "Create account" are announced as tabs, with the selected one marked.
- [ ] Password managers (iCloud Keychain / Google Password Manager) offer to fill both fields.

## 3. Approving a milestone (`/invoice/<invoice>`)

- [ ] The progress list says which step is current, once ("Awaiting payment, current step").
- [ ] "Approve and release" opens a confirmation, and focus moves to it. You hear the amount and
      who it goes to before confirming.
- [ ] After releasing, the success message is spoken without you moving.
- [ ] "Something's wrong?" opens the concern form; the text box is labelled "What needs to change?".

## 4. Home page

- [ ] Rotor → Headings lists every section in order.
- [ ] The demo invoice in the hero is read as one sentence ("Example: a 12,400 USDC invoice…"),
      not as a pile of numbers and a wallet address.
- [ ] Product cards read as their name and description, not the numbers in their pictures.

## Recording a problem

For anything that's confusing, note: phone and OS version, page, what you expected to hear,
what you heard. A screen recording with sound (Control Centre → Screen Recording, microphone on)
is the most useful thing you can attach.
