# Odd One Out

**Four party games where one player is not like the others, run by the BUSY Bar's two displays.**
Each player sees their secret word or role alone on the front. The back calls the players, guides the game, counts the votes and the victims, and says who has won. No cards, no phone passed around, nothing to print.

<p align="center">
  <img src="docs/demo.gif" alt="A game of Undercover and one of Wink Murder on a BUSY Bar: dealing the words, Mr White, the vote, the reveal, the murderer, a victim, the detective's accusations and the winner" width="504">
</p>

[BUSY Apps catalog](https://apps.busy.app/) · Category: Games · Five languages

## At a glance

- 🎲 **Four games in one app**: Impostor, Undercover, Spy and Wink Murder.
- 👥 **3 to 16 players** (Wink Murder: 4 or more).
- ⏱️ **5 to 30 minutes** a game.
- 🌍 **English, French, Spanish, German and Italian**, rules included, on the bar and in [`rules/`](rules).
- 🔒 **Secrets stay secret**: a word or a role only shows on the front, to its player, for as long as they look, and hides itself after 15 seconds.
- 🧮 **The bar keeps score**: who is still in, who was voted out, how many accusations are left, and when a side has won.
- 📴 **Works offline**: no account, no network, 480 words and 72 word pairs built in, in every language.

## Why it works on a BUSY Bar

Every game here needs two things at once: **one secret per player** and **one public screen for the whole table**. The BUSY Bar has exactly that, one device with two displays facing opposite ways.

![The front shows ALICE her secret word, APPLE; the back tells everyone else that Alice is looking](docs/hero.png)

- The **front** is private. Players come to it one at a time to see their word or role.
- The **back** is public. It calls the players, says who starts, runs the votes and turns over the cards of those who leave the game.

## The four games

![Impostor, Undercover, Spy and Wink Murder, as their menu shows them on the front](docs/games.png)

| Game | Players | The odd ones out | What the others try to do |
| --- | :---: | --- | --- |
| 🎭 **Impostor** | 3–16 | 1 impostor (2 from 7 players) has no word, only its theme | give clues to the secret word without giving it away |
| 🕶️ **Undercover** | 3–16 | 1 to 3 undercovers have a close word and don't know it; Mr White has none | find who doesn't quite fit, round after round of votes |
| 🕵️ **Spy** | 3–16 | 1 spy doesn't know the place | ask each other questions about the place, against the clock |
| 😉 **Wink Murder** | 4–16 | 1 murderer kills with a wink | the detective has 2 accusations to find the murderer |

## Undercover, step by step

| Step | Front (private) | Back (public) |
| --- | --- | --- |
| **1. Choose the game.** The wheel picks one of the four games. | ![Front: Undercover](docs/front-menu.png) | ![Back: Odd One Out, Undercover, 6 players](docs/back-menu.png) |
| **2. Players.** The back shows how many undercovers and Mr Whites there are. | ![Front: 6 players](docs/front-players.png) | ![Back: undercover, Mr White, civilian x4](docs/back-players.png) |
| **3. Deal.** Each player sees their word. Undercovers get a close word on the same card. | ![Front: Alice's word, APPLE](docs/front-deal.png) | ![Back: Alice, your turn](docs/back-deal.png) |
| **4. Clues.** The back says who starts and how many are still in. | ![Front: game on](docs/front-undercover.png) | ![Back: Bob starts](docs/back-undercover.png) |
| **5. Vote.** OK, the wheel picks the player, OK. | ![Front: Bob](docs/front-vote.png) | ![Back: who is voted out?](docs/back-vote.png) |
| **6. Mr White's last chance.** He says the word; the table answers YES or NO. | ![Front: YES](docs/front-mr-white.png) | ![Back: is it right?](docs/back-mr-white.png) |
| **7. The end.** The bar says which side won, then shows every role and both words. | ![Front: Undercover](docs/front-reveal.png) | ![Back: Chloe, brioche / croissant, Mr White Bob](docs/back-reveal.png) |

## Wink Murder, step by step

| Step | Front (private) | Back (public) |
| --- | --- | --- |
| **1. The murderer** sees MURDERER; the detective announces themselves. | ![Front: MURDERER](docs/front-murderer.png) | ![Back: Chloe is looking](docs/back-murderer.png) |
| **2. Play.** Winks fly; the back counts the living and the accusations left. | ![Front: game on](docs/front-wink.png) | ![Back: accusations left 2](docs/back-wink.png) |
| **3. A victim.** OK, pick the name: the murderer and the detective can't be chosen. | ![Front: Bob, dead](docs/front-dead.png) | ![Back: Bob, killed by the murderer](docs/back-dead.png) |
| **4. Accusation.** START, pick the suspect: the bar says right or wrong. | ![Front: David](docs/front-accusation.png) | ![Back: wrong, accusations left 1](docs/back-accusation.png) |
| **5. The winner.** The detective caught the murderer, or the murderer got everyone. | ![Front: right!](docs/front-winner.png) | ![Back: the detective wins](docs/back-winner.png) |

## How to play

1. Set the **player names** in the app's settings (optional) and pick a **language**.
2. In the menu, turn the wheel to choose the game. **OK** reads its rules on the bar; **START** goes on.
3. Choose the number of players, then **START** deals: each player comes to the front, presses **START** to see their secret and **OK** to hide it and pass.
4. Play! The back guides the rest.

The complete rules, in five languages: [English](rules/en.md) · [Français](rules/fr.md) · [Español](rules/es.md) · [Deutsch](rules/de.md) · [Italiano](rules/it.md).

## Controls

| Screen | Wheel | OK | START | BACK |
| --- | --- | --- | --- | --- |
| Menu | choose the game | read the rules | play | quit |
| Rules | scroll | change language | play | menu |
| Players | number of players | deal | deal | menu |
| Dealing | — | hide and pass | see your role | call the previous player again |
| Impostor, Spy | — | see a role again | twice: reveal | menu |
| Undercover | see a role again | vote someone out | twice: reveal | menu |
| Wink Murder | see a role again | someone died | the detective accuses | menu |
| Choosing a player | choose | confirm | — | cancel |

## Settings

- **Player names**, separated by commas. Without names, players are called PLAYER 1, PLAYER 2…
- **Language**: English, French, Spanish, German or Italian. OK on the rules screen also switches it.
- **Impostor: show the word's theme to the impostor** (on by default).
- **Undercover: add a Mr White from 5 players** (on by default).
- **Spy: round length**: 5, 8 or 10 minutes.

## FAQ

**Can someone cheat by looking at the front?** The back tells the others not to look, and a role hides itself after 15 seconds. The back never shows a secret while the game runs, only the cards of players who leave it.

**What if a player forgets their word?** In Undercover and Wink Murder turn the wheel, in Impostor and Spy press OK: choose the player, START shows their secret again.

**Why does the undercover not know they are undercover?** That's the heart of the game: their card looks exactly like the civilians' card, only the word differs. They find out from the others' clues, or at the vote.

## Build

```bash
npm install
npm run build        # builds the app
npm run app:install  # installs it on a BUSY Bar connected by USB
```

## License

See [LICENSE](LICENSE).
