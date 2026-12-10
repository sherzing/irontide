# Player feedback and feature requests: how others take them

status: research 2026-12-03, for the owner's decision · bead irontide-blf

A number in brackets links to the page a claim comes from. Quoted words are the source's own. **[community source]**
marks a fan wiki or forum post; **[vendor marketing]** marks a seller's claim about itself; **[unverified]** marks
what was not confirmed on a page that was opened; **[inferred]** marks a conclusion drawn here. "The game" is this
project. Persons are not named.

## In short

- **Games that ask inside the game keep the form tiny and let the game fill in the rest.** A kind, a text, send.
  Rust's form adds 19 fields by itself: build, hardware, server, level, position, a picture [[1]](https://wiki.facepunch.com/rust/receiving-reports).
- **Bugs and ideas go to different places.** Ideas go where others can see them and vote: a second repository,
  GitHub Discussions, a board, a chat server. Each needs an account from the person who posts; GitHub and Discord
  give accounts from 13 years [[38]](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) [[42]](https://discord.com/terms).
- **A voting board asks for more than the game has.** On one's own machine Fider needs Docker, PostgreSQL and a
  mail server [[24]](https://docs.fider.io/hosting-instance); a hosted board is a third party and mostly wants a sign-in from the player. Astuto was
  archived in February 2026 [[26]](https://github.com/astuto/astuto); UserVoice starts at $1,000 a month [[22]](https://www.uservoice.com/pricing).
- **Two ways need no secret on the server:** a file there, and a link that the player's browser opens. The link
  needs the player's own account. Whatever the server itself sends on needs a secret on each server.
- **An issue that the server makes on GitHub is public at once and has the owner as its author** [[35]](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories) [[30]](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens). Player
  text would reach the public tracker, and the agents that read it, unread.
- **Research: people seldom write and dislike being stopped; what a developer needs most is what a player can least
  give** [[50]](https://portal.fis.tum.de/en/publications/context-aware-user-feedback-in-continuous-software-evolution/) [[49]](https://neverworkintheory.org/2011/08/30/what-makes-a-good-bug-report.html). So: ask at a pause, keep it short, attach the state, answer.
- **Recommended (option 2 at the end):** a short form in the game, kept in a file on the server; the owner reads an
  entry before anything is passed on.

## How games take feedback inside the game

| Game or tool | Opens with | The form asks | Added without asking | Goes to | The player hears back | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Rust | F7 | Subject, message, and a type: General, Bug, Cheat, Abuse, Idea | Version, build, OS, CPU, GPU, memory, server address and name, level, position and view direction (`LevelPos`, `LevelRot`), minutes played, user id and name, a JPG picture (`Image`) | "sent to Facepunch". A server's owner can have reports posted "in their entirety" to an address of their own, with a private key | Not stated | [[1]](https://wiki.facepunch.com/rust/receiving-reports) |
| Subnautica (early access) | F8 | A text, and "a range of emoticons each acting as a submit button" [[3]](https://gamedeveloper.com/programming/in-game-feedback-forms) | A screenshot: "give the developers feedback and attach a screenshot" (press) [[2]](https://kotaku.com/subnautica-as-told-by-its-bug-reports-1823274701) | The studio; "all of these feedback reports have been anonymized and made publicly available" (press) [[2]](https://kotaku.com/subnautica-as-told-by-its-bug-reports-1823274701) | "Subnautica has a Steam achievement for feedback." [[3]](https://gamedeveloper.com/programming/in-game-feedback-forms) | [[2]](https://kotaku.com/subnautica-as-told-by-its-bug-reports-1823274701) [[3]](https://gamedeveloper.com/programming/in-game-feedback-forms) |
| Sentry feedback widget (web pages) | A button in a corner of the page | A message; sent through the API, "All feedback fields are optional, except `message`"; a screenshot, not on phones | The page's address, tags, "up to 60 seconds of replay recording" | Sentry, which alerts the owner | Not stated | [[4]](https://docs.sentry.io/product/user-feedback/) [[5]](https://docs.sentry.io/platforms/javascript/user-feedback/) |
| Fortnite, World of Warcraft, Guild Wars 2 | A menu entry, or `/bug` | A category and a text | Fortnite: a screenshot taken at sending. Guild Wars 2: the position in the world | The studio | World of Warcraft: no answer to a report | **[unverified]**: the three help pages refused to open; from search results |

Where the form is a web page outside the game:

| Game | Place | What a report must hold | Where ideas go | What becomes of it | Source |
| --- | --- | --- | --- | --- | --- |
| Factorio | The studio's forum | "Only one bug per report."; "log-file for every report!"; a save file; exact steps | Not in the bug forum | Staff move the topic to a sub-forum: "Resolved for the next release", "Not a bug", "Duplicates", "Won't fix" | [[7]](https://forums.factorio.com/3638) |
| Mindustry (open source) | GitHub issue form | Platform, build ("The build number under the title in the main menu."), the issue, steps, mods, a save file: all required. Logs. Five boxes to tick | "Do not make a new issue for feature requests!": a second repository. Questions: Discord | The issue's state | [[8]](https://raw.githubusercontent.com/Anuken/Mindustry/master/.github/ISSUE_TEMPLATE/bug_report.yml) [[9]](https://raw.githubusercontent.com/Anuken/Mindustry/master/.github/ISSUE_TEMPLATE/config.yml) |
| Lichess (open source, played in a browser) | GitHub issue forms | Exact URL, steps, what was expected, what happened, operating system, browser and version: all required. Screenshots if wished | A form of its own: "What would you like to add or change?", "Why would this be useful?" | The issue's state | [[10]](https://raw.githubusercontent.com/lichess-org/lila/master/.github/ISSUE_TEMPLATE/bug.yml) [[11]](https://raw.githubusercontent.com/lichess-org/lila/master/.github/ISSUE_TEMPLATE/feature-request.yml) |
| Barotrauma | GitHub | "Please follow the instructions in the issue template" | "This GitHub issue tracker is only intended for bug reports."; ideas "should be posted in the GitHub discussions" | Not stated | [[12]](https://github.com/FakeFishGames/Barotrauma/blob/master/CONTRIBUTING.md) |
| Krunker (browser shooter) | In the game, to report a player only; otherwise a support ticket | "You must be Level 10 or higher to submit in-game reports."; "Reports without clear proof may not be reviewed." | No first-party page on bugs or ideas was found | Not stated | [[13]](https://frvr.freshdesk.com/support/solutions/articles/80001089422-hacker-report) |

- **A kind comes first.** Rust has five types in one form [[1]](https://wiki.facepunch.com/rust/receiving-reports); the games on GitHub give bugs and ideas separate
  forms or places [[9]](https://raw.githubusercontent.com/Anuken/Mindustry/master/.github/ISSUE_TEMPLATE/config.yml) [[11]](https://raw.githubusercontent.com/lichess-org/lila/master/.github/ISSUE_TEMPLATE/feature-request.yml) [[12]](https://github.com/FakeFishGames/Barotrauma/blob/master/CONTRIBUTING.md).
- **The game says what it knows.** Inside the game, build, hardware and position travel with the entry [[1]](https://wiki.facepunch.com/rust/receiving-reports).
  Outside it, the player must type them, as required fields [[7]](https://forums.factorio.com/3638) [[8]](https://raw.githubusercontent.com/Anuken/Mindustry/master/.github/ISSUE_TEMPLATE/bug_report.yml) [[10]](https://raw.githubusercontent.com/lichess-org/lila/master/.github/ISSUE_TEMPLATE/bug.yml).
- **In-game forms do not say how a player hears back.** The public places do: a topic is moved [[7]](https://forums.factorio.com/3638), an issue is
  closed and labelled "shipped" [[16]](https://github.com/github/roadmap).

## Feature requests: votes, boards, roadmaps

- **Votes with a rule.** Old School RuneScape: "A feature poll is considered successful if it has achieved over 70%
  yes votes when it closes." A voter must be a member with "a total skill level of at least 300" and 25 hours of
  play. Bug fixes, small changes and prices are not polled [[14]](https://osrs.runescape.com/polling-charter).
- **A public place with votes.** "You can upvote discussions to give more visibility to the topics that matter to
  you" [[40]](https://docs.github.com/en/discussions/collaborating-with-your-community-using-discussions/participating-in-a-discussion). GitHub issues can be sorted by "The most added reaction" [[34]](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests).
- **A chat server.** Discord's guide for game makers: a `#feedback` forum channel ("Use Discord's Forum channel type
  here, not a regular text channel") with tags such as "Under Review" or "Implemented", and `#bug-reports` with
  rules "to include steps to reproduce the issue, platform, and game version" [[15]](https://docs.discord.com/developers/game-development/how-to-create-a-community-for-your-game).
- **A roadmap without promises.** GitHub's own: each item is an issue with labels, on a board by quarter; the issues
  are "read-only"; it "does not represent a commitment, guarantee, obligation or promise" [[16]](https://github.com/github/roadmap).

| Tool | Kind | Must the poster have an account? | Needs | Cost for a handful | Feed from a game page | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Canny | Hosted | Yes: a post needs an `authorID`, "The unique identifier of the post's author" | An account at Canny and its "secret API key" | "$0 / month" for 25 tracked users and 5 managers; Pro "starts at $79 / month billed yearly" | API: `posts/create` | [[18]](https://canny.io/pricing) [[19]](https://developers.canny.io/api-reference) |
| Featurebase | Hosted | A setting: "Let visitors submit Requests through the Feedback Portal and Feedback widget without signing in" (which plans: not stated) | An account at Featurebase | Free: 1 seat, 1 board, 1 roadmap. API and in-app feedback widget: from $29 a seat a month, billed yearly | Paid plans only | [[20]](https://www.featurebase.app/pricing) [[21]](https://help.featurebase.app/articles/0480699-anonymous-no-log-in-posting-upvoting-and-commenting) |
| Nolt | Hosted | A board setting **[unverified]** | Not read | About $29 a month for one board **[unverified]**: the price page refused to open | Not read | |
| UserVoice | Hosted | Not read | Not read | "starting at $1,000 / month"; no free plan | Not read | [[22]](https://www.uservoice.com/pricing) |
| Feature Upvote | Hosted | Not stated on the page | Not read | "$49/board/month"; 30 days free | REST API | [[17]](https://featureupvote.com/pricing/) |
| Fider | Open source; hosted, or on one's own machine | Yes: a sign-in link by e-mail, or Google, GitHub, Facebook | Own machine: "you need Docker to host Fider", "PostgreSQL 12+", and "Fider cannot start without an email provider, because sign-in links are sent by email." | Hosted: free under "a fair use policy of 250 feedback requests"; Pro "25$ USD/month". Own machine: free | API key of an administrator or collaborator; an administrator can act as another user (`X-Fider-UserID`) | [[23]](https://fider.io/pricing) [[24]](https://docs.fider.io/hosting-instance) [[25]](https://docs.fider.io/api/authentication) |
| Astuto | Open source | No: it lets "unregistered users" post | Docker Compose, PostgreSQL | Free, but "Astuto is not maintained anymore!"; archived on 8 February 2026 | REST API, webhooks | [[26]](https://github.com/astuto/astuto) |
| LogChimp | Open source | Not stated on the page | Docker Compose; the page lists no requirements | Free | An API reference exists; not read | [[27]](https://docs.logchimp.app/self-hosting/installation) |
| GitHub Discussions | Hosted, comes with the repository | Yes, a GitHub account: "You must be age 13 or older." [[38]](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) | Discussions switched on | Free | A token and the GraphQL call `createDiscussion` | [[39]](https://docs.github.com/en/graphql/guides/using-the-graphql-api-for-discussions) [[40]](https://docs.github.com/en/discussions/collaborating-with-your-community-using-discussions/participating-in-a-discussion) |
| Discord forum channel | Hosted | Yes, a Discord account: "at least 13 years old" [[42]](https://discord.com/terms) | A Discord server | Free | Not checked | [[15]](https://docs.discord.com/developers/game-development/how-to-create-a-community-for-your-game) |

## Ways for a server without accounts to pass feedback on

| Way | Secret the server must hold | Depends on | How it fails | Source |
| --- | --- | --- | --- | --- |
| A file on the server (or its log, as "trace" does today) | None | The disk. Under systemd a state folder (`StateDirectory=`) is made at start and is "not removed when the unit is stopped" | Disk full; nobody looks; lost if it lies in a folder that an update replaces **[inferred]** | [[46]](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html) |
| GitHub issue made by the server: `POST /repos/{owner}/{repo}/issues` | A fine-grained token with write access to "Issues" of the one repository. "Treat your access tokens like passwords." | Internet; GitHub; the token's expiry (30 days by default; unused for a year: removed) | 403 or 429 above 5,000 requests an hour, "80 content-generating requests per minute" or "500 content-generating requests per hour"; 422 "Validation failed, or the endpoint has been spammed."; 410 when issues are off. "Continuing to make requests while you are rate limited may result in the banning of your integration." | [[28]](https://docs.github.com/en/rest/issues/issues) [[29]](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens) [[30]](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) [[31]](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) |
| GitHub link that the page opens: `…/issues/new?title=…&body=…&labels=…` | None | The player's own GitHub account | Too much text: "414 URI Too Long". A player without an account stops at the sign-in **[inferred]** | [[32]](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue) |
| Discord webhook: `POST /webhooks/{webhook.id}/{webhook.token}` | The address itself: webhooks "do not require a bot user or authentication to use" | Internet; a Discord server; readers with accounts | Whoever learns the address can post. A text holds "up to 2000 characters" | [[41]](https://docs.discord.com/developers/resources/webhook) |
| Slack incoming webhook | The address: "Your webhook URL contains a secret." | Internet; a Slack workspace and app | 400, 403 or 404 with a reason. "Slack actively searches out and revokes leaked secrets." | [[43]](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks) |
| ntfy, a notice on the phone | The topic's name: "the topic is essentially a password" | Internet and ntfy.sh, or an ntfy server of one's own; the ntfy app | On ntfy.sh "the daily message limit is 250". "Each message can be up to 4,096 bytes long." Kept "for 12 hours": a notice, not a store | [[44]](https://docs.ntfy.sh/publish/) |
| E-mail sent by the server | A mail server's name, user and password. (A `mailto:` link in the page needs none, but shows the owner's address and needs a mail program on the player's machine **[inferred]**) | A mail account. Node has no built-in mail module, so a library or hand-written SMTP | Refused, or filed as spam **[inferred]** | [[45]](https://nodejs.org/docs/latest/api/) |
| Sentry user feedback | A DSN, which sits in the page | Sentry's SDK in the page; a Sentry account (free plan: "One user", "5k errors") | Player text and device data go to a third party **[inferred]** | [[5]](https://docs.sentry.io/platforms/javascript/user-feedback/) [[6]](https://sentry.io/pricing/) |

- **What an issue made by the server is.** Public: "Public repositories are accessible to everyone on the internet."
  [[35]](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories) Written by the token's owner: a token is "tied to the user who generated" it [[30]](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens), so the player is not the
  author and gets no notice. "This endpoint triggers notifications." [[28]](https://docs.github.com/en/rest/issues/issues) An issue form is a web page whose answers
  "are converted to markdown and added to the body of an issue" [[33]](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms); the call itself takes a `title` and a `body`
  [[28]](https://docs.github.com/en/rest/issues/issues).
- **Anyone may install a server.** A token or webhook address for the author's repository cannot ship in a public
  release **[inferred]**. On other people's servers only the file and the link work.

## What makes feedback come, and makes it useful

- **People seldom write, and do not want to be stopped.** A 2016 paper: "users have a low motivation to provide
  feedback and prefer applications which do not interrupt their work", and "Due to missing context information,
  developers have difficulties to analyze feedback" [[50]](https://portal.fis.tum.de/en/publications/context-aware-user-feedback-in-continuous-software-evolution/).
- **Asking inside the product.** One developer's account: asked online, players said little, mostly "yeah, it's ok";
  sitting beside a tester "does not scale"; so the form went into the game, with "just 2 text boxes and a submit
  button": "we need to make it as frictionless as possible for players to communicate feedback to us" [[3]](https://gamedeveloper.com/programming/in-game-feedback-forms). No
  measured comparison of inside against outside was found; sellers of feedback tools give figures without a study
  **[vendor marketing]** **[unverified]**.
- **When and how long.** "Wait until after users complete a real task to ask for feedback."; "A feedback survey
  should take around 1 minute to complete."; pair a closed question with "an optional form field where users can
  freely type their feedback" [[48]](https://www.nngroup.com/articles/user-feedback/). In a shooter the task ends with a match or a pause.
- **Attach the state.** A survey with 466 responses: "Most developers consider steps to reproduce, stack traces, and
  test cases as helpful, which are at the same time most difficult to provide for users." [[49]](https://neverworkintheory.org/2011/08/30/what-makes-a-good-bug-report.html) The game's page
  already knows build, level, mode, position, graphics setting, GPU and browser: the fields other games make a
  player type [[8]](https://raw.githubusercontent.com/Anuken/Mindustry/master/.github/ISSUE_TEMPLATE/bug_report.yml) [[10]](https://raw.githubusercontent.com/lichess-org/lila/master/.github/ISSUE_TEMPLATE/bug.yml). For an idea, Lichess asks the reason: "Why would this be useful?" [[11]](https://raw.githubusercontent.com/lichess-org/lila/master/.github/ISSUE_TEMPLATE/feature-request.yml)
- **Answer.** A study of "4.5 million reviews with 126,686 responses" in an app store: "responding may lead to an
  increase in the given rating" [[51]](https://research.monash.edu/en/publications/studying-the-dialogue-between-users-and-developers-of-free-apps-i/); 4.4% of answered reviews were raised, against 0.7% of the others
  **[unverified]** (a search result, not the opened page). Discord's guide: say it in public, "We fixed the issue
  `@Username` reported and shipped in v1.2." [[15]](https://docs.discord.com/developers/game-development/how-to-create-a-community-for-your-game) And: "Express gratitude and appreciation for the time users take"
  [[48]](https://www.nngroup.com/articles/user-feedback/).

## Risks and duties

A reading of the sources, not legal advice.

| Risk | What the source says | What it means here |
| --- | --- | --- |
| An address anyone can post to | "Define and enforce a maximum size of data on all incoming parameters and payloads"; "rate limiting"; mind "Third-party service providers' spending limit" [[53]](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption) | The trace route already caps a post at 16 KB and an address at 2 posts a second (the project's code). A flood that the server passes on spends the owner's limits at GitHub or a chat service [[31]](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) |
| Script in an entry that runs when the owner reads it | "use HTML entity encoding"; "remove references to unsafe sinks like innerHTML, and instead use textContent or value"; "Input validation can enforce expected formats, but it does not replace these protections." [[52]](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) | A page that lists entries writes them as text, never as HTML |
| Text that acts on GitHub | "typing @ plus their username or team name. This will trigger a notification"; "The text within the backticks will not be formatted." [[37]](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) | Player text in an issue goes inside a code block, or strangers are notified |
| Text that a coding agent reads | "Indirect prompt injections occur when an LLM accepts input from external sources, such as websites or files."; "Separate and clearly denote untrusted content" [[54]](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) | The tracker is driven by agents. An entry is data, never an instruction; a person decides what follows from it |
| Personal data in free text | Personal data is "any information relating to an identified or identifiable natural person", for example by "a name", "location data, an online identifier" [[56]](https://www.legislation.gov.uk/eur/2016/679/article/4/adopted). It must be "limited to what is necessary" and kept "no longer than is necessary" [[57]](https://www.legislation.gov.uk/eur/2016/679/article/5/adopted). The law leaves out processing "by a natural person in the course of a purely personal or household activity" [[55]](https://www.legislation.gov.uk/eur/2016/679/article/2/adopted) | A name, a remark about a friend, the server's address can sit in an entry. Among friends the exception may hold; whether it holds once entries stand in a public repository was not confirmed **[unverified]** |
| Players who may be children | EU: where consent is the basis and a service is offered directly to a child, it is lawful "where the child is at least 16 years old"; below that a parent consents; a state may lower the age, not below "13 years" [[58]](https://www.legislation.gov.uk/eur/2016/679/article/8/adopted). US: "Child means an individual under the age of 13."; the rule binds a site "operated for commercial purposes"; collecting includes "Enabling a child to make personal information publicly available in identifiable form", unless the operator deletes "all or virtually all personal information from a child's postings before they are made public" [[59]](https://www.law.cornell.edu/cfr/text/16/312.2); foreign sites "must comply with COPPA if they are directed to children in the United States" [[60]](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions) | Ways that need the player's own account shut out a child under 13 [[38]](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) [[42]](https://discord.com/terms). No entry is made public unread. The form asks for no age, e-mail or real name |
| How long entries are kept | "no longer than is necessary" [[57]](https://www.legislation.gov.uk/eur/2016/679/article/5/adopted). On GitHub an admin "can permanently delete an issue" [[36]](https://docs.github.com/en/issues/tracking-your-work-with-issues/administering-issues/deleting-an-issue); ntfy keeps a message 12 hours [[44]](https://docs.ntfy.sh/publish/) | A file can have an age limit. What was public may have been copied **[inferred]** |
| Plain HTTP | The browser's screen capture (`getDisplayMedia`) is "available only in secure contexts (HTTPS)", and "The user must be prompted for permission every time." [[47]](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia) | A picture has to come from the game's own canvas; it will not fit a 16 KB post **[inferred]** |

## Recommendation

*(The project's own reading of the above, for the owner to decide. Not part of the research.)*

Four options, the least machinery first. Build times are estimates **[inferred]**.

| Option | To build | To run | A player sees | The owner sees |
| --- | --- | --- | --- | --- |
| 1. A link to GitHub | A "Feedback" button that opens a new issue, filled in with build, level and settings [[32]](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue). Hours; no change to the server | Nothing | Leaves the game; needs a GitHub account; writes in public | An issue, with GitHub's notices; reactions as votes [[34]](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests) |
| 2. A form in the game, kept on the server | A button on the menu and the pause screen: a kind (bug, idea, other), one text box, send. The page adds what it knows. A route like `/trace` that appends to a file in a state folder; a private page that lists entries as text. One to two days | Nothing: no secret, no outside service, works on a private network | "Sent", and what was attached. Later: a "you asked, we did" list with a release | A list on the Mac or the phone. The owner marks an entry done, or passes a cleaned one to the tracker |
| 3. Option 2, and the server makes a public issue by itself | Option 2, a token and a call to GitHub [[28]](https://docs.github.com/en/rest/issues/issues). Half a day more | A token to renew on every server that reports; internet | As option 2 | Issues appear unread, in public, under the owner's name, in front of the agents |
| 4. A voting board (Fider on the own machine, or a hosted one) | Docker, PostgreSQL and a mail server [[24]](https://docs.fider.io/hosting-instance); or a seller's account and its script in the page | Upkeep; or money above the free limits [[18]](https://canny.io/pricing) [[20]](https://www.featurebase.app/pricing) | Leaves the game; signs in by e-mail; sees others' ideas and votes | A board with votes and states |

**Pick option 2.**

- **It fits who plays.** No account, any age, no internet. Options 1 and 4 ask a friend for an account or an e-mail
  address, and GitHub and Discord are closed to a child under 13 [[38]](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) [[42]](https://discord.com/terms).
- **It is what works elsewhere.** Inside the game, at a pause, short, with the state attached [[1]](https://wiki.facepunch.com/rust/receiving-reports) [[3]](https://gamedeveloper.com/programming/in-game-feedback-forms) [[48]](https://www.nngroup.com/articles/user-feedback/) [[49]](https://neverworkintheory.org/2011/08/30/what-makes-a-good-bug-report.html).
- **Nothing becomes public by itself.** The owner reads first. That one step answers four risks above: personal
  data, children, text that acts on GitHub, text aimed at the agents.
- **It works on every installed server, and an entry stays with that server's owner.** Rust does the same: a report
  goes to the studio, and a server's owner can receive it too [[1]](https://wiki.facepunch.com/rust/receiving-reports). To reach the game's author from someone else's
  server, the form can also show the link of option 1.
- **Most of it exists.** The trace route already takes small posts from the page, limits them per address and lets
  only text through.

Three things can wait. A notice on the owner's phone through ntfy, without the entry's text, costs one topic name in
the server's settings [[44]](https://docs.ntfy.sh/publish/). A picture from the game's canvas needs a size limit of its own. Votes say little among a
handful of friends **[inferred]**; the one game above that decides by votes limits who may vote [[14]](https://osrs.runescape.com/polling-charter).

Open points for the interview:

1. On a server someone else installed, whose is the feedback: that owner's, the game's author's, or both?
2. How does a player hear what became of an entry, with no account: a list in the menu, or release notes?
3. May players see each other's ideas and add a "me too"?
4. A picture with the entry, yes or no? It can show names and whatever was on screen.
5. How long are entries kept, and can a player take one back?
6. How does the owner open the list: a page behind a key set at install, or the file itself?

## Not found

- **Pages that refused to open.** The help pages of Epic, Blizzard and ArenaNet on their in-game forms; the
  Subnautica studio's forum posts on F8; Nolt's prices; Valheim's board at Feature Upvote; Satisfactory's question
  site; Mozilla's page on "Report broken site"; Lichess's contact page.
- **Hades II.** That F10 opens a bug report was seen in forum and wiki results only **[community source]**.
- **Subnautica's numbers.** The 2015 talk was not read; a "13%" in [[3]](https://gamedeveloper.com/programming/in-game-feedback-forms) is not explained there.
- **The papers' full texts.** [[49]](https://neverworkintheory.org/2011/08/30/what-makes-a-good-bug-report.html), [[50]](https://portal.fis.tum.de/en/publications/context-aware-user-feedback-in-continuous-software-evolution/) and [[51]](https://research.monash.edu/en/publications/studying-the-dialogue-between-users-and-developers-of-free-apps-i/) were read as abstracts only.
- **The law's official copies.** EUR-Lex and the US eCFR did not open; the texts were read in the copies named in
  the sources. No court ruling on the household exception and publishing online was read.
- **GitHub details.** Which token permission `createDiscussion` needs; whether an issue form changes anything for an
  issue made through the API (the forms page does not mention the API [[33]](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms)).
- **Smaller gaps.** Whether Feature Upvote, LogChimp and Nolt let a person post without an account. A first-party
  description of a feedback form inside a browser shooter.

## Sources

1. <https://wiki.facepunch.com/rust/receiving-reports> — Facepunch's wiki for Rust, "Receiving reports": the F7 dialog and what it sends. First-party.
2. <https://kotaku.com/subnautica-as-told-by-its-bug-reports-1823274701> — Kotaku, February 2018, on Subnautica's F8 feedback reports. Press.
3. <https://gamedeveloper.com/programming/in-game-feedback-forms> — Game Developer blog, March 2015, "In-game feedback forms": one developer's account of building the form after Subnautica's talk. A developer's own write-up.
4. <https://docs.sentry.io/product/user-feedback/> — Sentry docs, "User Feedback". First-party.
5. <https://docs.sentry.io/platforms/javascript/user-feedback/> — Sentry docs, user feedback in the JavaScript SDK. First-party.
6. <https://sentry.io/pricing/> — Sentry's price page. First-party.
7. <https://forums.factorio.com/3638> — Factorio forum, the staff's rules for bug reports. First-party.
8. <https://raw.githubusercontent.com/Anuken/Mindustry/master/.github/ISSUE_TEMPLATE/bug_report.yml> — Mindustry's bug report form on GitHub. First-party.
9. <https://raw.githubusercontent.com/Anuken/Mindustry/master/.github/ISSUE_TEMPLATE/config.yml> — Mindustry's issue settings: where ideas and questions go. First-party.
10. <https://raw.githubusercontent.com/lichess-org/lila/master/.github/ISSUE_TEMPLATE/bug.yml> — Lichess's bug report form on GitHub. First-party.
11. <https://raw.githubusercontent.com/lichess-org/lila/master/.github/ISSUE_TEMPLATE/feature-request.yml> — Lichess's feature request form on GitHub. First-party.
12. <https://github.com/FakeFishGames/Barotrauma/blob/master/CONTRIBUTING.md> — Barotrauma's CONTRIBUTING file. First-party.
13. <https://frvr.freshdesk.com/support/solutions/articles/80001089422-hacker-report> — Krunker's support desk, how to report a player. First-party.
14. <https://osrs.runescape.com/polling-charter> — Old School RuneScape, "Polling charter". First-party.
15. <https://docs.discord.com/developers/game-development/how-to-create-a-community-for-your-game> — Discord's developer docs, "How Do I Create a Community For My Game?". First-party.
16. <https://github.com/github/roadmap> — GitHub's public roadmap repository, README. First-party.
17. <https://featureupvote.com/pricing/> — Feature Upvote's price page. First-party (a seller's own page).
18. <https://canny.io/pricing> — Canny's price page. First-party (a seller's own page).
19. <https://developers.canny.io/api-reference> — Canny's API reference. First-party.
20. <https://www.featurebase.app/pricing> — Featurebase's price page. First-party (a seller's own page).
21. <https://help.featurebase.app/articles/0480699-anonymous-no-log-in-posting-upvoting-and-commenting> — Featurebase's help page on posting without signing in. First-party.
22. <https://www.uservoice.com/pricing> — UserVoice's price page. First-party (a seller's own page).
23. <https://fider.io/pricing> — Fider's price page. First-party.
24. <https://docs.fider.io/hosting-instance> — Fider docs, "Hosting on Docker". First-party.
25. <https://docs.fider.io/api/authentication> — Fider docs, API keys and acting as another user. First-party.
26. <https://github.com/astuto/astuto> — Astuto's repository on GitHub, README and archive notice. First-party.
27. <https://docs.logchimp.app/self-hosting/installation> — LogChimp docs, installation. First-party.
28. <https://docs.github.com/en/rest/issues/issues> — GitHub docs, REST API for issues, "Create an issue". First-party.
29. <https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens> — GitHub docs, permissions a fine-grained token needs per call. First-party.
30. <https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens> — GitHub docs, personal access tokens. First-party.
31. <https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api> — GitHub docs, rate limits of the REST API. First-party.
32. <https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue> — GitHub docs, "Creating an issue", with the pre-filled link. First-party.
33. <https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms> — GitHub docs, issue forms. First-party.
34. <https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests> — GitHub docs, filtering and sorting issues. First-party.
35. <https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories> — GitHub docs, "About repositories". First-party.
36. <https://docs.github.com/en/issues/tracking-your-work-with-issues/administering-issues/deleting-an-issue> — GitHub docs, "Deleting an issue". First-party.
37. <https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax> — GitHub docs, writing syntax: mentions, code. First-party.
38. <https://docs.github.com/en/site-policy/github-terms/github-terms-of-service> — GitHub's Terms of Service. First-party.
39. <https://docs.github.com/en/graphql/guides/using-the-graphql-api-for-discussions> — GitHub docs, the GraphQL API for Discussions. First-party.
40. <https://docs.github.com/en/discussions/collaborating-with-your-community-using-discussions/participating-in-a-discussion> — GitHub docs, taking part in a discussion: upvotes. First-party.
41. <https://docs.discord.com/developers/resources/webhook> — Discord's developer docs, webhooks. First-party.
42. <https://discord.com/terms> — Discord's Terms of Service. First-party.
43. <https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks> — Slack docs, incoming webhooks. First-party.
44. <https://docs.ntfy.sh/publish/> — ntfy docs, "Publishing", with limits. First-party.
45. <https://nodejs.org/docs/latest/api/> — Node.js docs, the list of built-in modules. First-party.
46. <https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html> — systemd manual, `systemd.exec`, `StateDirectory=`. First-party.
47. <https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia> — MDN, `getDisplayMedia()`. Reference.
48. <https://www.nngroup.com/articles/user-feedback/> — Nielsen Norman Group, "User-Feedback Requests: 5 Guidelines", March 2023. Usability research firm.
49. <https://neverworkintheory.org/2011/08/30/what-makes-a-good-bug-report.html> — "What Makes a Good Bug Report?" (FSE 2008), its abstract as shown by a review site for software research. Research, read second-hand.
50. <https://portal.fis.tum.de/en/publications/context-aware-user-feedback-in-continuous-software-evolution/> — "Context-aware user feedback in continuous software evolution" (CSED 2016), abstract at the university's portal. Research.
51. <https://research.monash.edu/en/publications/studying-the-dialogue-between-users-and-developers-of-free-apps-i/> — "Studying the dialogue between users and developers of free apps in the Google Play Store" (Empirical Software Engineering, 2018), abstract at a university portal. Research.
52. <https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html> — OWASP, Cross Site Scripting Prevention Cheat Sheet. Security foundation.
53. <https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption> — OWASP API Security Top 10 (2023), "Unrestricted Resource Consumption". Security foundation.
54. <https://genai.owasp.org/llmrisk/llm01-prompt-injection/> — OWASP Top 10 for LLM applications, "Prompt Injection". Security foundation.
55. <https://www.legislation.gov.uk/eur/2016/679/article/2/adopted> — Regulation (EU) 2016/679 (GDPR), Article 2, as adopted; copy at legislation.gov.uk. Law.
56. <https://www.legislation.gov.uk/eur/2016/679/article/4/adopted> — GDPR, Article 4, as adopted; same copy. Law.
57. <https://www.legislation.gov.uk/eur/2016/679/article/5/adopted> — GDPR, Article 5, as adopted; same copy. Law.
58. <https://www.legislation.gov.uk/eur/2016/679/article/8/adopted> — GDPR, Article 8, as adopted; same copy. Law.
59. <https://www.law.cornell.edu/cfr/text/16/312.2> — 16 CFR 312.2, the COPPA rule's definitions; copy at Cornell's Legal Information Institute. Law.
60. <https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions> — US Federal Trade Commission, "Complying with COPPA: Frequently Asked Questions". Regulator.
