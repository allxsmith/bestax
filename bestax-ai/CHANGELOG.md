## [1.7.1](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.7.0...@allxsmith/bestax-ai@1.7.1) (2026-12-22)


### Bug Fixes

* **bestax-ai:** keep a message's hidden text inside the message in ChatThread ([ceb819d](https://github.com/allxsmith/bestax/commit/ceb819dc4e7e404d711e24e6fe45c36e4618b6d3)), closes [#2720](https://github.com/allxsmith/bestax/issues/2720)

# [1.7.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.6.1...@allxsmith/bestax-ai@1.7.0) (2026-12-21)


### Bug Fixes

* **bestax-ai:** fit a morph's shapes into the first shape's viewBox ([6fe1bc3](https://github.com/allxsmith/bestax/commit/6fe1bc36f31c750ba8975b8ddcc7b91d527a97e7))
* **bestax-ai:** size ThinkingMark's blur to the mark's size ([dc9b61f](https://github.com/allxsmith/bestax/commit/dc9b61ff8bcb123c5d3165969e2ab64b27b675cb))


### Features

* **bestax-ai:** add ThinkingMark, a logo that moves while the assistant thinks ([a38f112](https://github.com/allxsmith/bestax/commit/a38f1129527ebd7f9e4054536770424c348e6819)), closes [#2869](https://github.com/allxsmith/bestax/issues/2869)

## [1.6.1](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.6.0...@allxsmith/bestax-ai@1.6.1) (2026-12-15)


### Bug Fixes

* **bestax-ai:** follow a disabled Fieldset in Composer, as bestax-bulma's inputs do ([0745521](https://github.com/allxsmith/bestax/commit/0745521e8e9c370e6cd52ed381e089bd602eddbe))
* **bestax-ai:** load bestax-bulma's mixins without its keyframes ([18ac8f4](https://github.com/allxsmith/bestax/commit/18ac8f4028efc1d0f6f09f54366758540812672a)), closes [#2628](https://github.com/allxsmith/bestax/issues/2628)

# [1.6.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.5.0...@allxsmith/bestax-ai@1.6.0) (2026-12-09)


### Bug Fixes

* **bestax-ai:** count a reply in flight at mount only when one shows, and pass React 18's leg ([b5d66f2](https://github.com/allxsmith/bestax/commit/b5d66f23ed0f767e8d61f7d8eeca7aba1bff080c)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** draw the thread's focus ring just inside its edge ([50d8da9](https://github.com/allxsmith/bestax/commit/50d8da9d66c43352d4f52b1f2437c6b849c3e806)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** follow a reply to its end once the reader is past its question at the bottom ([4e56952](https://github.com/allxsmith/bestax/commit/4e56952ce62e474419db37376e2ea412ae4d5438)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** follow each new question in ChatThread, and keep a reply's end to announce ([238b934](https://github.com/allxsmith/bestax/commit/238b9341c7466acde96e8aee7490fac4f7527445)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** keep a reader's scroll up that lands before the thread's own scroll reports ([e44d583](https://github.com/allxsmith/bestax/commit/e44d583a2c33b326c6513126398a9533752df6fa)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** keep ChatThread's messages under its jump button ([40c8f65](https://github.com/allxsmith/bestax/commit/40c8f65c240b7676f293b190527bda8160182d77)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** let a reply go on after an approval, and name the thread with aria-label ([e8fefc1](https://github.com/allxsmith/bestax/commit/e8fefc1da46731056384e6aa23f65ed0eb5c747f)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** stop ChatThread following on any scroll up, and announce a replaced reply ([46c6dfe](https://github.com/allxsmith/bestax/commit/46c6dfe564a37db0333ce97f41bf3cbf4a89863c)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** take a reader back to the bottom only for a question that comes with its reply ([faf7ee1](https://github.com/allxsmith/bestax/commit/faf7ee1c058e707dc7d67a171238c0c275b0f54c)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)
* **bestax-ai:** take only messages appended at the end as a reply's question ([42f2d12](https://github.com/allxsmith/bestax/commit/42f2d1210d7d76a0909ceca53b719d7a726115a7)), closes [#2609](https://github.com/allxsmith/bestax/issues/2609)


### Features

* **bestax-ai:** add ChatThread, the chat log that follows a streaming reply ([ca05221](https://github.com/allxsmith/bestax/commit/ca052211b3fe06d9b7f1c62750d1b787645d1e05)), closes [#2615](https://github.com/allxsmith/bestax/issues/2615) [#2609](https://github.com/allxsmith/bestax/issues/2609)

# [1.5.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.4.0...@allxsmith/bestax-ai@1.5.0) (2026-12-09)


### Bug Fixes

* **bestax-ai:** give Composer's buttons bestax's focus outline ([fcda397](https://github.com/allxsmith/bestax/commit/fcda397b71cc4dc7ee2b4b0a37d456848e180693))
* **bestax-ai:** hand focus on after a removal the app confirmed, and to the right neighbour ([c404f8e](https://github.com/allxsmith/bestax/commit/c404f8e4a977b5c56096c85bbb97ca57df7dd785))
* **bestax-ai:** keep Composer's drop overlay above what the box holds ([1a3acb3](https://github.com/allxsmith/bestax/commit/1a3acb38c0bba0279e949312182fc503878c4a9c))
* **bestax-ai:** keep Composer's focus and draft in the cases round two found ([cc0e498](https://github.com/allxsmith/bestax/commit/cc0e4987bfaa5e4ee384e6f4782320277ee2f152))
* **bestax-ai:** leave focus where it is when a delayed removal lands ([b9b367b](https://github.com/allxsmith/bestax/commit/b9b367b793f4051bfd2eee61cf459c578075e1e3))
* **bestax-ai:** send from Composer's own button, never a form's submit ([cccbfaf](https://github.com/allxsmith/bestax/commit/cccbfafcff13a56d9cf7ba649d7c4659023bc00d))
* **bestax-ai:** tell a user who moved on from one who lost focus with the removal ([c7550fe](https://github.com/allxsmith/bestax/commit/c7550fed27b4b7fbdb9a25a0b4292e5329baba9a))


### Features

* **bestax-ai:** add Composer, the box a message is written and sent in ([8ddd970](https://github.com/allxsmith/bestax/commit/8ddd97075c7170d9b84697fb94405a6f7dc35e0e)), closes [#2611](https://github.com/allxsmith/bestax/issues/2611)

# [1.4.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.3.0...@allxsmith/bestax-ai@1.4.0) (2026-12-08)


### Bug Fixes

* **bestax-ai:** keep FileCard's thumbnails off plain http, and download only what's on the site ([734e835](https://github.com/allxsmith/bestax/commit/734e835c76cc9ed13aff66051536315523f426a2))
* **bestax-ai:** read the page's origin once FileCard has hydrated, as the server rendered it ([fe0f552](https://github.com/allxsmith/bestax/commit/fe0f552e64576b0d1d7e10242b80ace6ec3d47d3))
* **bestax-ai:** refuse a scheme-less host in a file's URL, and a path that throws on its way back ([f5b873d](https://github.com/allxsmith/bestax/commit/f5b873ddff3c8c5e7b3cd95f24687301a7986114)), closes [#2633](https://github.com/allxsmith/bestax/issues/2633)
* **bestax-ai:** take a rooted path a <base> moves elsewhere as elsewhere, and render no revoked URL ([c6a19ec](https://github.com/allxsmith/bestax/commit/c6a19ec5702a8d072fe87ce12faaea8dbb88ce6f))
* **bestax-ai:** write FileCard's link target out for _self too ([2b5844e](https://github.com/allxsmith/bestax/commit/2b5844efa44f3769e520b3e137e171614ee7b564))


### Features

* **bestax-ai:** add FileCard, a file in a chat ([ad0db39](https://github.com/allxsmith/bestax/commit/ad0db396c6765e99e76cfae60223a274c90451bb)), closes [#2610](https://github.com/allxsmith/bestax/issues/2610)

# [1.3.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.2.0...@allxsmith/bestax-ai@1.3.0) (2026-12-08)


### Bug Fixes

* **bestax-ai:** let a reply's table scroll in a ChatEntry, and keep a shown name's look ([b3acc12](https://github.com/allxsmith/bestax/commit/b3acc125bd8a3517cdeb4b19c46860feb41e305c))
* **bestax-ai:** name an empty-named ChatEntry after its sender, and keep its time's line ([38d14e3](https://github.com/allxsmith/bestax/commit/38d14e3f158a3abfd7480bb2407cc414966667e3))


### Features

* **bestax-ai:** add ChatEntry, one message in a chat ([bc0ae33](https://github.com/allxsmith/bestax/commit/bc0ae33ef163830aa687aeebd6733cec2c9ac02f)), closes [#2608](https://github.com/allxsmith/bestax/issues/2608)

# [1.2.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.1.0...@allxsmith/bestax-ai@1.2.0) (2026-12-08)


### Features

* **bestax-ai:** let Markdown's codeBlockProps collapse long code blocks ([5eaab67](https://github.com/allxsmith/bestax/commit/5eaab67c540f340eb4fd125cb406117945760708)), closes [#2603](https://github.com/allxsmith/bestax/issues/2603)

# [1.1.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-ai@1.0.0...@allxsmith/bestax-ai@1.1.0) (2026-12-03)


### Bug Fixes

* **bestax-ai:** act after a commit only if its callback left the reply to it ([9e9db24](https://github.com/allxsmith/bestax/commit/9e9db24e0b4d69ad5933929e00f4f2e1b221000c))
* **bestax-ai:** ask no later call's needsApproval once one stops the chat ([240f9c6](https://github.com/allxsmith/bestax/commit/240f9c60f5dfd18b2a6acaf355d9f879357244a4))
* **bestax-ai:** build useConvos actions on the newest render's values ([83e8fbc](https://github.com/allxsmith/bestax/commit/83e8fbc0121e34c96728a4b9cb0293e720d7aa7d))
* **bestax-ai:** build useConvos changes on the caller's list when it holds it ([54e97f5](https://github.com/allxsmith/bestax/commit/54e97f542dfcf06d824ac0b7ea6474d4f6aace9f))
* **bestax-ai:** check the question after the last build, and refuse a setMessages that undoes itself ([76f8d06](https://github.com/allxsmith/bestax/commit/76f8d0681c3cee98f55944229a8d660213b2c882))
* **bestax-ai:** check the reply again after every app callback ([3daecb7](https://github.com/allxsmith/bestax/commit/3daecb7be3b22ece320b59bedef767387659a723))
* **bestax-ai:** commit a stopped reply before telling its request to stop ([36996fc](https://github.com/allxsmith/bestax/commit/36996fc6647fbb177e6751e0e6eefd471038fe13))
* **bestax-ai:** end a turn that lost its question where the caller hears an error ([779ae67](https://github.com/allxsmith/bestax/commit/779ae6795c84741ef5cbdc101207eb8e48ad3fc6))
* **bestax-ai:** fail an MCP tool call whose result is flagged as an error ([9eded28](https://github.com/allxsmith/bestax/commit/9eded28b2527d6e8fc4e3b7a8805f0521c751529))
* **bestax-ai:** find a call again after stopping its tool for the app's output ([38779c9](https://github.com/allxsmith/bestax/commit/38779c9eec6240538d7a72da2d18fbaef9c50448))
* **bestax-ai:** find an OpenAI tool call by its id before its index ([978087f](https://github.com/allxsmith/bestax/commit/978087ffa87287e1604e8eecd8dc5553049811a1))
* **bestax-ai:** go on after parallel tool calls when the user acted on any ([b7c2b8c](https://github.com/allxsmith/bestax/commit/b7c2b8c5c99fd8a70768d5b9c55a573119291b50))
* **bestax-ai:** hand the hooks a render's options only once it commits ([00f007c](https://github.com/allxsmith/bestax/commit/00f007c9de4ff8c5de2137aa6ab9601ab24e1fe7))
* **bestax-ai:** hold an Anthropic tool call with no input until the stop reason ([1fed412](https://github.com/allxsmith/bestax/commit/1fed412663f89caf84ae8661f09fbc42a0f82868))
* **bestax-ai:** hold each async step to the reply it started for ([e28e4e9](https://github.com/allxsmith/bestax/commit/e28e4e9293b3220e6bf3dc1040babf151992a34c))
* **bestax-ai:** keep a change the app's code makes without settling anything ([1a58de7](https://github.com/allxsmith/bestax/commit/1a58de7e4a364e9d332b5acd1fa521dbf4a999a1))
* **bestax-ai:** keep a metadata field named __proto__ as a field ([e216843](https://github.com/allxsmith/bestax/commit/e216843a3aa283c5e2b9c37fee9de6ddb9f23112))
* **bestax-ai:** keep a streaming reply's parent, strand no running call, keep a fetch's own error ([1bbe4c3](https://github.com/allxsmith/bestax/commit/1bbe4c3652d4839aa9743938e014d1a8958fe55b))
* **bestax-ai:** keep an Anthropic compaction block's summary ([7e3ae7d](https://github.com/allxsmith/bestax/commit/7e3ae7d22f32f75fa0186a78848623f3dfb1f647))
* **bestax-ai:** keep each reply's status and continuation true around the app's code ([78eff21](https://github.com/allxsmith/bestax/commit/78eff214419563f85c1ef918d4f5c05f71916b1d))
* **bestax-ai:** keep OpenAI tool call indexes and ids to their own calls ([31abe52](https://github.com/allxsmith/bestax/commit/31abe52f2ca7f9e95fb6ce0d9f61cc7f8d10d60a))
* **bestax-ai:** keep the hooks' own state when an older render comes first ([72f8f2b](https://github.com/allxsmith/bestax/commit/72f8f2bf3a5cb3a0f75989330bf6e491c4ab1f61))
* **bestax-ai:** keep the message metadata an AI SDK route sends ([8ebb8fc](https://github.com/allxsmith/bestax/commit/8ebb8fc610d1c891d4b066e3c4cb1531f2179d90))
* **bestax-ai:** keep what a call's first response said, and make up no input for a call cut short ([c1fc2b8](https://github.com/allxsmith/bestax/commit/c1fc2b8d4442ac800df7c402e44dbb8895cd9d3d))
* **bestax-ai:** leave a set-aside reply waiting while another call in it still waits ([ce49edc](https://github.com/allxsmith/bestax/commit/ce49edc481c1bc2d6a329477865dc29462a1b9c5))
* **bestax-ai:** make no approval ids for a reply that was stopped as it ended ([c888ed1](https://github.com/allxsmith/bestax/commit/c888ed1bea98a90f746f34b438883c4b37fc25a0))
* **bestax-ai:** make no id for a file stored after the chat stopped ([3d425a4](https://github.com/allxsmith/bestax/commit/3d425a4188cfa47330475d8610e27f0cc7641c71))
* **bestax-ai:** make the chat engine's own changes before it runs the app's code ([212d8d9](https://github.com/allxsmith/bestax/commit/212d8d997f1402033468eb16051061b7177c806c))
* **bestax-ai:** open a new conversation only if it's still in the list ([47da251](https://github.com/allxsmith/bestax/commit/47da251b4be411bc599a01dbd9e023de4329a3ba))
* **bestax-ai:** parse no event of a stream once a parser call has stopped it ([3c39bab](https://github.com/allxsmith/bestax/commit/3c39baba2fe3340ec739e7d2a9bc1311973516ae))
* **bestax-ai:** read an Anthropic file's data URL in any case ([e6daeb6](https://github.com/allxsmith/bestax/commit/e6daeb6536bab12bae94ecfab78017df11bba200))
* **bestax-ai:** regenerate only where the history still puts the reply ([4619d1b](https://github.com/allxsmith/bestax/commit/4619d1b174ee171fa063c53d27284d7466c82c2d))
* **bestax-ai:** report an error the app's code throws on a stream as itself ([c707dd0](https://github.com/allxsmith/bestax/commit/c707dd0d4e8a61eec9305bd7e557ea413765cb6b))
* **bestax-ai:** report stops as stops, build the request after buildRequest, strand no reply ([bff8333](https://github.com/allxsmith/bestax/commit/bff8333f357dcc889ea8f10ce313f3bc458e934c))
* **bestax-ai:** say a reply paused when a server tool's turn did ([0e92750](https://github.com/allxsmith/bestax/commit/0e92750f40f1e0366775a5dcb060d84ec7ac53be))
* **bestax-ai:** send a paused server tool call back only to resume its turn ([d79357e](https://github.com/allxsmith/bestax/commit/d79357ec41579f1d3ec84138ece2197703670f16))
* **bestax-ai:** send a pending server tool call back with the browser's results ([79c26b5](https://github.com/allxsmith/bestax/commit/79c26b5c00aa98a61d7cddba5208374cb3b9bdff))
* **bestax-ai:** send a tool decision to the call the user sees ([11084ef](https://github.com/allxsmith/bestax/commit/11084ef77691930eda9b9f0bdebfcc81517f23ba))
* **bestax-ai:** send a tool decision with no reply named only to the branch on screen ([6560a6a](https://github.com/allxsmith/bestax/commit/6560a6a3139f61b11b397a54db5ba21430604e48))
* **bestax-ai:** send an AI SDK route only the approvals it asked for ([80802a3](https://github.com/allxsmith/bestax/commit/80802a3e1f76f890b794fd47b7840eff9817762b))
* **bestax-ai:** send no call without its result, and stop reading at a stop ([43e0de8](https://github.com/allxsmith/bestax/commit/43e0de844f78ff32ffe341876802dbc78c8a01b9))
* **bestax-ai:** send no request once the app's code drops the reply's question ([3128faf](https://github.com/allxsmith/bestax/commit/3128faf1f4b73df3195b913cd6fd4a5e9bf52387))
* **bestax-ai:** stop a reply in flight that the history marks as settled ([a884219](https://github.com/allxsmith/bestax/commit/a88421982485261d0f33d766e3400e971be692c4))
* **bestax-ai:** stop a send waiting on its upload when another reply goes on ([a0b7bca](https://github.com/allxsmith/bestax/commit/a0b7bcaaab6271350e47745fd8fce60dd9eb4dfb))
* **bestax-ai:** stop what a new history drops only once it's applied ([f99f9e4](https://github.com/allxsmith/bestax/commit/f99f9e496c900f9c70168eead47a2c1ce55d23ce))
* **bestax-ai:** take a new epoch for every new turn, continuations included ([accb418](https://github.com/allxsmith/bestax/commit/accb418cae33f0a8dc2444793b6efa6d8e3d72aa))
* **bestax-ai:** take the page an Anthropic web fetch read as a source ([782ea4b](https://github.com/allxsmith/bestax/commit/782ea4b30c71a8ec556e68e8e0d63c56214f241a))
* **bestax-ai:** tell uploads and tools to stop only once the chat has stopped ([dc09ba5](https://github.com/allxsmith/bestax/commit/dc09ba5310a6072a36fdad312d334c5d92e3466c))
* **bestax-ai:** tell what a stop or a new history drops even when saving throws ([f1f2452](https://github.com/allxsmith/bestax/commit/f1f2452bdee5cbdcb4ee52f071255cdfad3294e8))
* **bestax-ai:** treat an Anthropic turn resumed after a pause as unfinished again ([e1504e8](https://github.com/allxsmith/bestax/commit/e1504e803ca131242ccb601ce1bf3a12aa8815c1))


### Features

* **bestax-ai:** add useChat, useConvos and adapters, with a scripted stream ([8a646c5](https://github.com/allxsmith/bestax/commit/8a646c56aa095c0522a211e6b103479171a4b4c1))

# 1.0.0 (2026-12-02)


### Bug Fixes

* **bestax-ai:** close link openers once each, autolinks included ([551d2e9](https://github.com/allxsmith/bestax/commit/551d2e975f3f89a565d81f1e1a13e6554d3aa0f3))
* **bestax-ai:** find HTML block starts and ends as plain text ([05ea548](https://github.com/allxsmith/bestax/commit/05ea5489481e8e3fce072b224a2b18ace53a4a19))


### Features

* **bestax-ai:** add Markdown, a streaming markdown renderer for model replies ([fdfa96a](https://github.com/allxsmith/bestax/commit/fdfa96ab8042c756b1eed10be2736b6df82f59db)), closes [#2477](https://github.com/allxsmith/bestax/issues/2477)
