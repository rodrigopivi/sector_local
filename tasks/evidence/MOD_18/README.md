# MOD_18 — How to publish the two libraries

25 December 2026. A recommendation for the owner. **Nothing was published, and nothing changes until the owner says yes.** This is not legal advice.

## In short

**Share both libraries in one new public repository that starts empty, under the MIT licence. Put them on npm later, `gen-core` first.** npm is the public place from which programmers install parts. A version there can hardly be taken back.

## 1. What is ready

| | `gen-core` | `world-builder` |
|---|---|---|
| What it does | Repeatable random choices, checked files, stages of a quest | Streets, lots and houses from a description |
| Used by the game | Yes, in many places | Not yet. Only a small bridge to the graphics exists |
| Rights | No outside code, city data or story was found | The same |
| Tested | Installs alone and works, with old examples as a check | The same |
| **Advice** | Share the source now, npm after a trial | Share the source now, marked as an experiment. npm only after the game has built a real street with it |

**Not ready:** no licence, only one kind of computer tested, and no user outside this project yet.

**Stays private:** the game, Arequipa's map data, photos, people, voices, story and missions, the graphics code, the Blender work, the board and all evidence.

See [MOD_16](../MOD_16/README.md) for origins and [MOD_17](../MOD_17/README.md) for the checks.

## 2. Where

| Way | Good | Bad |
|---|---|---|
| Open this repository | Nothing | **Not possible.** Its history holds private and restricted things, also those deleted since |
| **New public repository** | Clean, easy to read, correctable | Changes must be carried over from here |
| Automatic public mirror of `packages` | Always up to date | One mistake here is public at once. History must be filtered each time |
| npm | Others install it with one line | Nearly permanent, and people expect upkeep |

**A clean start.** Make an empty repository and copy in only the finished files. The first commit has no past. Do not copy or filter this history.

Three things need care:

- **The checking tools cannot go as they are.** Their list of forbidden words contains places and story of the game, and the list of origins names private cards and commits. The new repository needs a small check of its own.
- **Some tests stay here**, because they read city data or game content.
- **The author's mail address** is written into every commit. Use the anonymous address the host offers.

Work goes on here. A person looks through each release and copies it over.

## 3. Licence

Without a licence [nobody may use the code](https://choosealicense.com/no-permission/), even when they can read it.

| Choice | Others may | Others must | Fits "let others reuse parts"? |
|---|---|---|---|
| [**MIT**](https://opensource.org/license/mit) | Do nearly anything, also sell it in closed products | Keep the short notice | **Yes, the simplest** |
| [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) | The same, with a written permission for patents | Keep notices, pass on the licence, mark changed files | Yes, but longer |
| [MPL-2.0](https://www.mozilla.org/en-US/MPL/2.0/) | The same. Their own files may stay closed | [Share their changes to our files](https://www.mozilla.org/en-US/MPL/2.0/FAQ/) | Partly. Some will avoid it |
| Stay closed | Nothing without asking | Ask | No |

**Recommendation: MIT for both.** It is short, and Three.js and Vite have it too. Choose Apache-2.0 if patents matter to you. Choose MPL-2.0 if improvements must come back. MIT also means that somebody may earn money with this code and owe nothing.

The game itself stays closed.

**The open question: code written with AI.** Nearly all of it was. The United States Copyright Office says that [only what a human shaped enough is protected](https://www.copyright.gov/newsnet/2025/1060.html), and that prompts alone are not enough. Other countries may differ. For parts of this code a licence might therefore not hold. With MIT little is lost, because it asks for so little.

The public terms for consumers of [Anthropic](https://www.anthropic.com/legal/consumer-terms) and [OpenAI](https://openai.com/policies/row-terms-of-use/) pass their rights in the output to the user. Both also forbid some uses that compete with them. Which terms belong to the accounts used here was not checked.

## 4. Names

The public npm pages were read on 25 December 2026, without login.

- **`gen-core`: no package has this name, but npm will probably refuse it.** A package `gencore` exists, and npm [does not accept names that differ only in punctuation](https://blog.npmjs.org/post/168978377570/new-package-moniker-rules.html).
- **`world-builder`: no package has this name.** A `worldbuilder` was withdrawn in 2024. Whether it still blocks the name is not known.

**Use names with a prefix**, such as `@yourname/gen-core`. The prefix is the name of [your npm account or organisation](https://docs.npmjs.com/about-scopes), so nobody else can take or confuse it. We would then change the names in the game too, which is a small job.

## 5. Steps

| | Step | Who | Can it be undone? |
|---|---|---|---|
| 1 | Answer the questions below | **Owner decides** | Yes |
| 2 | Prepare the new repository in a private folder: licence, names, version 0.1.0, own check, short page about support | We can do | Yes |
| 3 | Read every file once, as a stranger would | Owner and we | Yes |
| 4 | Create the public repository and upload | **Owner decides** | **Partly.** It can be deleted, but copies remain, and whoever got it under MIT keeps that right |
| 5 | Run the checks there on Linux, and wait about a month | We can do | Yes |
| 6 | Create the npm account with two-step login | **Owner decides** | Yes, but the [public mail address of the account](https://docs.npmjs.com/creating-a-new-npm-user-account) stays in each package. Use one made for this |
| 7 | Put `gen-core` on npm | **Owner decides** | **Hardly.** [npm allows removal](https://docs.npmjs.com/policies/unpublish) in the first 72 hours if no other package needs it, later only under strict conditions. A used version number never comes back |
| 8 | Put `world-builder` on npm, once the game uses it | **Owner decides** | **Hardly**, as above |

Before each upload the owner says yes once more. No program uploads by itself.

## 6. Upkeep and risks

- **Support:** no promises. Answers come when there is time. The first page says so.
- **Code from others:** not at first, because each author brings new rights. Ideas and reports of mistakes are welcome.
- **Work:** we prepare releases and answers, the owner approves them. If interest ends, the repository is marked as archived.
- **Risks that remain:** the AI question above, a likeness to outside code that our comparison could not see, results that might differ on another kind of computer, and the time that strangers' questions take.

## 7. Questions for the owner

| | Question | Our suggestion |
|---|---|---|
| 1 | Share at all? | Yes, the two libraries and nothing else |
| 2 | Which licence? | MIT for both |
| 3 | Which name stands in the licence? A person, a company or a pen name | Your own name, or a company if one owns the game |
| 4 | Did anybody besides you and the AI assistants write part of this code? | If not, confirm it in one sentence. If so, ask them first |
| 5 | Which prefix on npm and which account for the repository? | The same short name for both, without the name of the game |
| 6 | npm now or later? | Later, after about a month in public |
| 7 | Do you want a lawyer to look at it? | Yes, if you want to earn money with it or a company is involved |

If the first answer is no, nothing is lost: the game keeps using both.

## Not verified

The outside pages were read through a tool that quotes and summarises them, not in full. npm shows whether it accepts a name only when somebody publishes. No host for the repository was compared.
