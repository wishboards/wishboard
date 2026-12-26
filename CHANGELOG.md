# Changelog

## [1.50.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.50.1...wishboard-v1.50.2) (2026-12-26)


### Bug Fixes

* **build:** retry emoji font download, cache fonts in CI ([#804](https://github.com/wishboards/wishboard/issues/804)) ([82b3883](https://github.com/wishboards/wishboard/commit/82b3883a71a2f9fd03996a102ef4e46382ae992f))
* **deps-dev:** bump es-toolkit from 1.49.0 to 1.54.0 ([#776](https://github.com/wishboards/wishboard/issues/776)) ([be3f9db](https://github.com/wishboards/wishboard/commit/be3f9dbeaeed4c79100692a5f19224def1a99806))
* **deps-dev:** bump the dev-dependencies group across 1 directory with 11 updates ([#801](https://github.com/wishboards/wishboard/issues/801)) ([169056c](https://github.com/wishboards/wishboard/commit/169056c53266273ccd6b55864296b4fd09f2688c))
* **deps:** bump @asteasolutions/zod-to-openapi from 9.1.0 to 9.3.0 ([#791](https://github.com/wishboards/wishboard/issues/791)) ([f71342b](https://github.com/wishboards/wishboard/commit/f71342b27ef10bfe82e808c8da474235fec46f38))
* **deps:** bump @aws-sdk/client-apigatewaymanagementapi ([#792](https://github.com/wishboards/wishboard/issues/792)) ([b4f0b28](https://github.com/wishboards/wishboard/commit/b4f0b2850afcc0d5e1fe2d7c60e776056481a7b5))
* **deps:** bump @aws-sdk/client-cloudwatch from 3.1186.0 to 3.1194.0 ([#803](https://github.com/wishboards/wishboard/issues/803)) ([3722837](https://github.com/wishboards/wishboard/commit/3722837d647d26b1ea6b6457ed3379015b4ace8d))
* **deps:** bump @aws-sdk/client-cloudwatch-logs ([#793](https://github.com/wishboards/wishboard/issues/793)) ([9fbd3b9](https://github.com/wishboards/wishboard/commit/9fbd3b9b0c32b6e1b1b0ba2d256d517ccd96b5f6))
* **deps:** bump @aws-sdk/client-s3 from 3.1186.0 to 3.1194.0 ([#790](https://github.com/wishboards/wishboard/issues/790)) ([9f3a279](https://github.com/wishboards/wishboard/commit/9f3a279f01bcb1c13a3cdb8176139e2b445bb2c4))
* **deps:** bump @aws-sdk/client-ssm from 3.1186.0 to 3.1194.0 ([#802](https://github.com/wishboards/wishboard/issues/802)) ([23dfbbd](https://github.com/wishboards/wishboard/commit/23dfbbd81241dd04250160dfd4a86e18aa4e3c48))
* **deps:** bump astro from 7.4.14 to 7.5.2 in /docs ([#783](https://github.com/wishboards/wishboard/issues/783)) ([6e6917e](https://github.com/wishboards/wishboard/commit/6e6917ea9f4aab82567c656ec548a8f257634da0))
* **deps:** bump postcss-selector-parser from 7.1.7 to 7.2.1 in /docs ([#778](https://github.com/wishboards/wishboard/issues/778)) ([52efd03](https://github.com/wishboards/wishboard/commit/52efd0379932467cb24d839d883ef84860b0974e))
* **deps:** bump SonarSource/sonarqube-scan-action from 8.5.1 to 9.0.0 ([#786](https://github.com/wishboards/wishboard/issues/786)) ([6f4beba](https://github.com/wishboards/wishboard/commit/6f4beba10b870fb500fd7c67408463b28002131d))
* **deps:** bump the actions-minor-and-patch group with 3 updates ([#784](https://github.com/wishboards/wishboard/issues/784)) ([90367a4](https://github.com/wishboards/wishboard/commit/90367a4e4b45e066ee4e75f581d624d05446bb4c))
* **deps:** fix(deps): bump @astrojs/starlight from 0.43.3 to 0.43.4 in /docs in the production-patches group ([c537864](https://github.com/wishboards/wishboard/commit/c5378640dc1ca39e36b040e68ad1bfb13bc090c6))
* **deps:** fix(deps): bump astro from 7.5.2 to 7.5.3 in /docs in the production-patches group ([824de60](https://github.com/wishboards/wishboard/commit/824de60ef71e4b9aab859e872fdd605251727ef1))
* **deps:** fix(deps): bump the production-patches group with 2 updates ([91c4ee7](https://github.com/wishboards/wishboard/commit/91c4ee7dd5483e2251e9cf790ea0c043a21504aa))
* **watchdog:** assign tracking issue via WATCHDOG_ASSIGNEE variable ([#779](https://github.com/wishboards/wishboard/issues/779)) ([8808072](https://github.com/wishboards/wishboard/commit/8808072bb07fe41ce0e85c79d7a9154330409c8d))

## [1.50.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.50.0...wishboard-v1.50.1) (2026-12-22)


### Bug Fixes

* **deps:** update ws and semver, watch @stryker-mutator/core for minimatch ([#773](https://github.com/wishboards/wishboard/issues/773)) ([#774](https://github.com/wishboards/wishboard/issues/774)) ([6fc542e](https://github.com/wishboards/wishboard/commit/6fc542ee52094e4fefb7b17d336042cd587388c7))

## [1.50.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.49.0...wishboard-v1.50.0) (2026-12-18)


### Features

* **client:** add CI payload budget and migrate UI chrome to --wb-* tokens ([#770](https://github.com/wishboards/wishboard/issues/770)) ([4e0e55f](https://github.com/wishboards/wishboard/commit/4e0e55fe45e6de4910035e7d490b551ac7017bda))
* **governance:** add organic rule proposals and Convert to Rule action ([#766](https://github.com/wishboards/wishboard/issues/766)) ([b71b378](https://github.com/wishboards/wishboard/commit/b71b378d99412656fe1da1122130358bd807ca41))


### Bug Fixes

* **admin:** migrate remaining confirm() calls to ConfirmDialog ([#764](https://github.com/wishboards/wishboard/issues/764)) ([768122f](https://github.com/wishboards/wishboard/commit/768122ffce0f52366543805566ab9680b13082c7))
* **ci:** allow indirect dev-only semver-minor updates to auto-merge ([#768](https://github.com/wishboards/wishboard/issues/768)) ([665f5ae](https://github.com/wishboards/wishboard/commit/665f5ae651f900946a6dc9dbdfe72f049d9738fb))
* **ci:** fix dependabot-automerge metadata keys, ecosystems, and gh repo flag ([#767](https://github.com/wishboards/wishboard/issues/767)) ([105a176](https://github.com/wishboards/wishboard/commit/105a176eef03b97af60148e6f4fd451274eaa38a))
* **deps:** bump @astrojs/starlight from 0.43.2 to 0.43.3 in /docs in the production-patches group across 1 directory ([e11a6b5](https://github.com/wishboards/wishboard/commit/e11a6b569dfaf51bbbf973e349446e4186e31ed7))
* **deps:** bump the production-patches group across 1 directory with 2 updates ([e44a91f](https://github.com/wishboards/wishboard/commit/e44a91f2221a7876029f6002680cc737fd9fbfc8))

## [1.49.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.48.2...wishboard-v1.49.0) (2026-12-15)


### Features

* add aggregate Wishmail inbox and fix mobile Inbox dead-end ([#738](https://github.com/wishboards/wishboard/issues/738)) ([845b589](https://github.com/wishboards/wishboard/commit/845b589fb656bc6b23bf30ce0ca461157e465e2a))
* add convention profile, db reset-demo CLI/workflow, and clean up backlog ([#747](https://github.com/wishboards/wishboard/issues/747)) ([cdaefdf](https://github.com/wishboards/wishboard/commit/cdaefdf1d0fd8c3bf7c1704ae0f5906714f8c718))
* add Search discoverability, pagination beyond 50, and flag ConfirmDialog ([#743](https://github.com/wishboards/wishboard/issues/743)) ([ad9d54c](https://github.com/wishboards/wishboard/commit/ad9d54c3bee2efd5a73279427812c5ad64c31c01))
* add wish TTL/renewal and admin profile overrides UI ([#745](https://github.com/wishboards/wishboard/issues/745)) ([e259c90](https://github.com/wishboards/wishboard/commit/e259c905d2f466bd7150f188dbd584a0dedcae99))
* Phase 3 attendee trust, profile isolation, Home pulse, and mobile polish ([#709](https://github.com/wishboards/wishboard/issues/709), [#710](https://github.com/wishboards/wishboard/issues/710), [#712](https://github.com/wishboards/wishboard/issues/712), [#713](https://github.com/wishboards/wishboard/issues/713), [#714](https://github.com/wishboards/wishboard/issues/714)) ([#744](https://github.com/wishboards/wishboard/issues/744)) ([08019cb](https://github.com/wishboards/wishboard/commit/08019cbe98d3b4312d7c6ed53eac3adfc4a0f207))
* simplify Enter-a-Wish and harden anonymous success panel ([#739](https://github.com/wishboards/wishboard/issues/739)) ([1ec58a1](https://github.com/wishboards/wishboard/commit/1ec58a1c300f63f753a3c13e116ab6480d2470f9))


### Bug Fixes

* resolve Phase 1 bugs (logout, governance gate, PosterPage, counter, mobile nav) ([#737](https://github.com/wishboards/wishboard/issues/737)) ([6b7ecde](https://github.com/wishboards/wishboard/commit/6b7ecde9ec9cfe1ad31f9a30605885283ecb4ce2))

## [1.48.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.48.1...wishboard-v1.48.2) (2026-11-28)


### Bug Fixes

* **serverless:** avoid immutable 1-year cache on unhashed sticker assets ([#693](https://github.com/wishboards/wishboard/issues/693)) ([4941f3c](https://github.com/wishboards/wishboard/commit/4941f3c8f28c1bd4cd7852a012163f97ae2e6530))

## [1.48.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.48.0...wishboard-v1.48.1) (2026-11-28)


### Bug Fixes

* **stickers:** add SVG xmlns namespace and reuse sticker matcher in AttributeInput ([#690](https://github.com/wishboards/wishboard/issues/690)) ([a4a818b](https://github.com/wishboards/wishboard/commit/a4a818b92876551adbf673c4cdf5ae122c31c434))

## [1.48.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.47.0...wishboard-v1.48.0) (2026-11-28)


### Features

* **admin:** Phase 4 - assisted CC0/MIT sticker matching, YAML export, E2E, and docs ([#683](https://github.com/wishboards/wishboard/issues/683)) ([ebf3bd1](https://github.com/wishboards/wishboard/commit/ebf3bd111e51ab90a1d52b0eed37e898ba302dda))


### Bug Fixes

* **build:** prepare profile sticker assets and guard Dockerfile runtime imports ([#688](https://github.com/wishboards/wishboard/issues/688)) ([350e0e6](https://github.com/wishboards/wishboard/commit/350e0e6fd75d8aa91a82f79844ecb0b346e82b32))


### Performance Improvements

* **test:** optimize test project pools and harden tooling configurations ([#687](https://github.com/wishboards/wishboard/issues/687)) ([5b9f067](https://github.com/wishboards/wishboard/commit/5b9f067208b843b8bdcb5df4696e993f88f0b4fd))

## [1.47.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.46.0...wishboard-v1.47.0) (2026-11-28)


### Features

* **ai:** Phase 3 - runtime taxonomy_proposals harvester and Admin Governance Queue ([#680](https://github.com/wishboards/wishboard/issues/680)) ([6014065](https://github.com/wishboards/wishboard/commit/601406566d7fcc8dabda2053cc0b2aa612ab4fc6))
* **cli:** add --pull-policy flag to kiosk deploy and run ([#684](https://github.com/wishboards/wishboard/issues/684)) ([a625b64](https://github.com/wishboards/wishboard/commit/a625b64275d462262263647e24ee128c83000a68))


### Bug Fixes

* **docker:** copy src/shared into runner stage for svgSanitizer ([#685](https://github.com/wishboards/wishboard/issues/685)) ([d6f987e](https://github.com/wishboards/wishboard/commit/d6f987e56f4a751e0aa5e42353c79950ea9d5097))

## [1.46.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.45.0...wishboard-v1.46.0) (2026-11-28)


### Features

* add license-vetted lifestyle taxonomy seed catalogs and static analyzer CLI ([#675](https://github.com/wishboards/wishboard/issues/675)) ([bceccf3](https://github.com/wishboards/wishboard/commit/bceccf31a840e497316f4dca9055a2b572342121))
* **config:** Phase 2 - declarative SVG stickers and DB-over-YAML profile override layer ([#679](https://github.com/wishboards/wishboard/issues/679)) ([33a56c3](https://github.com/wishboards/wishboard/commit/33a56c351e840ad864c8c69ea89133289ab2aa52))


### Bug Fixes

* **test:** route test environments via Vitest projects ([#678](https://github.com/wishboards/wishboard/issues/678)) ([9038433](https://github.com/wishboards/wishboard/commit/90384338065c6ed9c912f4271cf53376f5a2dca4))

## [1.45.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.44.0...wishboard-v1.45.0) (2026-11-22)


### Features

* **ai:** deliver real-time creator-authorized WebSocket notifications when AI suggestions land ([#653](https://github.com/wishboards/wishboard/issues/653)) ([c90cdc7](https://github.com/wishboards/wishboard/commit/c90cdc7a8c6d2391db87b7ff01d11f2ed55e2238))


### Bug Fixes

* resolve 5 SonarQube issues introduced in [#655](https://github.com/wishboards/wishboard/issues/655) and [#656](https://github.com/wishboards/wishboard/issues/656) ([#657](https://github.com/wishboards/wishboard/issues/657)) ([fd0c72a](https://github.com/wishboards/wishboard/commit/fd0c72af9e834c6659b53136dd53756a980681a1))
* resolve 69 zero-tradeoff SonarQube issues ([#655](https://github.com/wishboards/wishboard/issues/655)) ([fe39dac](https://github.com/wishboards/wishboard/commit/fe39dac05ee67be307c48956347c71badbdaed03))
* resolve Rank 1 SonarQube issues (socket, dropzone, a11y, CSS) ([#658](https://github.com/wishboards/wishboard/issues/658)) ([aa12051](https://github.com/wishboards/wishboard/commit/aa120513dc99d6817eb714f8174d2c3a42ea8187))

## [1.44.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.43.0...wishboard-v1.44.0) (2026-11-22)


### Features

* **ai:** Phase 1 interactive chips, desired guardrails, client conflict resolution & responsive modal (ADR 0012) ([#645](https://github.com/wishboards/wishboard/issues/645)) ([19cc7d3](https://github.com/wishboards/wishboard/commit/19cc7d3da8f21ded961e9e1404bfe061f96c2296))
* **ai:** Phase 2 signed-in profile scope control and profile conflict detection (ADR 0012) ([#647](https://github.com/wishboards/wishboard/issues/647)) ([b523bfc](https://github.com/wishboards/wishboard/commit/b523bfc85abfce1fa20d4481f3f438c7f77cdb1a))
* sticker-aware non-lossy wish streamlining in AI review (ADR 0012 phase 3) ([#649](https://github.com/wishboards/wishboard/issues/649)) ([38e314d](https://github.com/wishboards/wishboard/commit/38e314d34aa807e1057073c190493b5a4aff2c58))


### Bug Fixes

* **ai:** fall back to gemini-flash-lite-latest and local heuristics on transient cloud errors ([#639](https://github.com/wishboards/wishboard/issues/639)) ([9f44aa9](https://github.com/wishboards/wishboard/commit/9f44aa94a752e15c6115606c45ed7c70897ff39e))

## [1.43.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.42.0...wishboard-v1.43.0) (2026-11-22)


### Features

* **ai:** async Lambda AI tagging, semantic search UX, AI status, and Manage Wish overrides ([#636](https://github.com/wishboards/wishboard/issues/636)) ([073dc86](https://github.com/wishboards/wishboard/commit/073dc860614d90b287106090209323f8d7fa2c9c))
* **ci:** support opt-in serverless targets in SERVERLESS_PROFILES and document defaults ([#634](https://github.com/wishboards/wishboard/issues/634)) ([7f9cc65](https://github.com/wishboards/wishboard/commit/7f9cc65410c9fa242d4098d63209ff16d7154b55))
* **kiosk:** forward AI environment variables in Docker Compose and kiosk CLI ([#637](https://github.com/wishboards/wishboard/issues/637)) ([6d0e3b3](https://github.com/wishboards/wishboard/commit/6d0e3b35ce235a43cd27eb3ecfccd380343e5d77))


### Bug Fixes

* **cli:** stop creating unreferenced unprefixed GitHub repo variables in bootstrap and oidc ([#638](https://github.com/wishboards/wishboard/issues/638)) ([75b18fb](https://github.com/wishboards/wishboard/commit/75b18fb9e906007b37a09428a4f82a52213dcc37))

## [1.42.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.41.0...wishboard-v1.42.0) (2026-11-22)


### Features

* **ai:** implement decomposable and optional AI integration ([#332](https://github.com/wishboards/wishboard/issues/332)) ([#628](https://github.com/wishboards/wishboard/issues/628)) ([91f7ca5](https://github.com/wishboards/wishboard/commit/91f7ca54c476b0e33812fcb442af843016c5b39d))
* **cli:** turnkey AI API key and SSM bootstrap configuration ([#632](https://github.com/wishboards/wishboard/issues/632)) ([27cf4fc](https://github.com/wishboards/wishboard/commit/27cf4fc23755f4b00f81299b735278881184e33d))
* **serverless:** support AI parameters and SSM API key in serverless deploy ([#631](https://github.com/wishboards/wishboard/issues/631)) ([30a1c22](https://github.com/wishboards/wishboard/commit/30a1c22569ffd0103879c5c95b761228f28b42a3))


### Bug Fixes

* **ai:** auto-route Gemini cloud endpoints and drain AI queue in Lambda ([#633](https://github.com/wishboards/wishboard/issues/633)) ([223dfc0](https://github.com/wishboards/wishboard/commit/223dfc0c04ae6e0180635583320f78d1aa731ba2))

## [1.41.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.40.0...wishboard-v1.41.0) (2026-11-18)


### Features

* **docs:** implement Storybook UI component catalog and a11y checks ([#398](https://github.com/wishboards/wishboard/issues/398)) ([#618](https://github.com/wishboards/wishboard/issues/618)) ([5235f9c](https://github.com/wishboards/wishboard/commit/5235f9cb4db07626bea535e99dffc7a79aabafef))


### Bug Fixes

* **docs:** enlarge card preview and provide sample identity sticker assets ([#621](https://github.com/wishboards/wishboard/issues/621)) ([2ab1390](https://github.com/wishboards/wishboard/commit/2ab139081d887980a1485a02e09c1e166eb87898))
* **test:** exclude static route guard and storybook stories from Stryker mutation runs ([#620](https://github.com/wishboards/wishboard/issues/620)) ([ee0b5ea](https://github.com/wishboards/wishboard/commit/ee0b5eafd986df74a332dd2f77639bbfabe738e3))

## [1.40.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.39.0...wishboard-v1.40.0) (2026-11-17)


### Features

* **backup:** schedule automated backups, recovery verification, and off-device retention ([#615](https://github.com/wishboards/wishboard/issues/615)) ([2af7170](https://github.com/wishboards/wishboard/commit/2af717062079f88d8a6c9baf441bf036191c0378))
* **cli:** automate external site bootstrapping ([#399](https://github.com/wishboards/wishboard/issues/399)) ([#617](https://github.com/wishboards/wishboard/issues/617)) ([8e1b67b](https://github.com/wishboards/wishboard/commit/8e1b67bff769208ff5648f18d06cb7ac8fb4a5b2))

## [1.39.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.38.0...wishboard-v1.39.0) (2026-11-11)


### Features

* **cli:** add db backup, restore, and verify-backup commands ([#610](https://github.com/wishboards/wishboard/issues/610)) ([44a0282](https://github.com/wishboards/wishboard/commit/44a0282581e52892653c3f3f850957e1a385ab01))


### Bug Fixes

* **docker:** ship package.json in the production image so the bundled CLI runs ([#611](https://github.com/wishboards/wishboard/issues/611)) ([8d390b6](https://github.com/wishboards/wishboard/commit/8d390b67ea7af06a3624ca6cf80e10de8b3e72c6))
* **kiosk:** prune superseded Docker images during Pi kiosk deployment ([#608](https://github.com/wishboards/wishboard/issues/608)) ([dc4aa25](https://github.com/wishboards/wishboard/commit/dc4aa25554d4a59f57400d96b813396ac9e975f5))

## [1.38.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.37.0...wishboard-v1.38.0) (2026-11-11)


### Features

* **api:** caulk client-server contract seam with typed OpenAPI client and route guard ([#605](https://github.com/wishboards/wishboard/issues/605)) ([d80de20](https://github.com/wishboards/wishboard/commit/d80de209047b0b131a255242816821fc310d390e))


### Performance Improvements

* **scanner:** offload OpenCV frame processing to Web Worker ([#606](https://github.com/wishboards/wishboard/issues/606)) ([a740209](https://github.com/wishboards/wishboard/commit/a7402095348d938702cea2bff9edeaa03747b8e0))

## [1.37.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.36.0...wishboard-v1.37.0) (2026-11-10)


### Features

* **auth:** add change passphrase flow and audit theme button contrast ([#603](https://github.com/wishboards/wishboard/issues/603)) ([64d6156](https://github.com/wishboards/wishboard/commit/64d6156e237ab13c3b13ca672e3310da5d5aba7d))


### Bug Fixes

* **admin:** key passphrase reset on username and read new_passphrase ([#601](https://github.com/wishboards/wishboard/issues/601)) ([d3fb923](https://github.com/wishboards/wishboard/commit/d3fb9232fa7808eb8305c15bdec31c308fe35678))
* **test:** silence repetitive console output during test runs ([#604](https://github.com/wishboards/wishboard/issues/604)) ([8c921e4](https://github.com/wishboards/wishboard/commit/8c921e499237ead0747be7598ff05fdd557699d2))

## [1.36.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.35.1...wishboard-v1.36.0) (2026-11-09)


### Features

* **ui:** implement event-host branding studio and dynamic client re-theming (ADR 0011 Phase 4) ([#599](https://github.com/wishboards/wishboard/issues/599)) ([7cf4f8b](https://github.com/wishboards/wishboard/commit/7cf4f8b06212b589d40d67baa66099f98c2cdfe3))

## [1.35.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.35.0...wishboard-v1.35.1) (2026-11-09)


### Bug Fixes

* resolve account auth debounce and guest wish entry contacts layout ([#597](https://github.com/wishboards/wishboard/issues/597)) ([f8fc1a3](https://github.com/wishboards/wishboard/commit/f8fc1a3e885e93202304a8ebbfb3db028f792566))

## [1.35.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.34.3...wishboard-v1.35.0) (2026-11-09)


### Features

* **ui:** implement mobile companion UX, bottom sheet drawers, and 5-tab navigation (ADR 0011 Phase 3) ([#595](https://github.com/wishboards/wishboard/issues/595)) ([85bedd6](https://github.com/wishboards/wishboard/commit/85bedd65bddf2cd30025c4b568dcf87128f30444))
* **ui:** implement tactile 3x5 card styling and pushpin personalization (ADR 0011 Phase 2) ([#594](https://github.com/wishboards/wishboard/issues/594)) ([c90d3ef](https://github.com/wishboards/wishboard/commit/c90d3effa19c2d63828f050d3bc1d65c890dd1e1))
* **ui:** implement visual foundation and CSS token engine (ADR 0011 Phase 1) ([#591](https://github.com/wishboards/wishboard/issues/591)) ([7afe443](https://github.com/wishboards/wishboard/commit/7afe44383f74f600236c7ecec2cedcde6dca60f7))

## [1.34.3](https://github.com/wishboards/wishboard/compare/wishboard-v1.34.2...wishboard-v1.34.3) (2026-11-09)


### Bug Fixes

* **docs:** reconcile ADR 0003 links, Design 0003 navigation spec, and deploy instructions ([#590](https://github.com/wishboards/wishboard/issues/590)) ([44c307e](https://github.com/wishboards/wishboard/commit/44c307e8b3882e32efc5b499cac145c200d1b002))
* upgrade Vitest to v5 and reconcile docs, ADRs, and backlog ([#584](https://github.com/wishboards/wishboard/issues/584)) ([98ec4a1](https://github.com/wishboards/wishboard/commit/98ec4a1918104b8e742e5f2ea901bddc52c16ce7))

## [1.34.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.34.1...wishboard-v1.34.2) (2026-11-07)


### Bug Fixes

* **deps:** update production runtime dependencies and docs packages ([d368fe9](https://github.com/wishboards/wishboard/commit/d368fe9afaf543bc2c6b46b0fba6717f7bc1a1fe))

## [1.34.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.34.0...wishboard-v1.34.1) (2026-10-31)


### Bug Fixes

* **seeder:** await Promise.allSettled on concurrent user and wish inserts ([#572](https://github.com/wishboards/wishboard/issues/572)) ([11df72f](https://github.com/wishboards/wishboard/commit/11df72f4796d80c3e1fefaf2c6f788a18158b0e2))


### Performance Improvements

* **seeder:** execute demo reset and seed in a single atomic db.batch transaction ([#574](https://github.com/wishboards/wishboard/issues/574)) ([142e3d0](https://github.com/wishboards/wishboard/commit/142e3d0430a48c2e82ec2f3a0123b282f3dbd01e))

## [1.34.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.33.2...wishboard-v1.34.0) (2026-10-31)


### Features

* **deps:** package dependency updates for deployment ([66c48f5](https://github.com/wishboards/wishboard/commit/66c48f5c5a0df0ef18d5590c080d05a40126d249))

## [1.33.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.33.1...wishboard-v1.33.2) (2026-10-18)


### Bug Fixes

* **ci:** restore release-please outputs and wire dispatch input to downstream jobs ([#554](https://github.com/wishboards/wishboard/issues/554)) ([a6fe3e2](https://github.com/wishboards/wishboard/commit/a6fe3e2b1633838a019991861740aed0fa4d6b8f))

## [1.33.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.33.0...wishboard-v1.33.1) (2026-10-16)


### Bug Fixes

* **a11y:** add aria-hidden to decorative SVGs and resolve CSS table specificity ([#551](https://github.com/wishboards/wishboard/issues/551)) ([b50aec3](https://github.com/wishboards/wishboard/commit/b50aec3e6d259909ffe8fcc19869f509926ae79c))

## [1.33.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.32.1...wishboard-v1.33.0) (2026-10-15)


### Features

* **api:** decouple API version lifecycle with release-please and OpenAPI contract governance ([#543](https://github.com/wishboards/wishboard/issues/543)) ([7245c48](https://github.com/wishboards/wishboard/commit/7245c48fbeaa1123275bac1deca461b50fdd88f7))


### Bug Fixes

* **ci:** bootstrap API release at 1.0.0 and truncate pre-split history ([#546](https://github.com/wishboards/wishboard/issues/546)) ([e073bed](https://github.com/wishboards/wishboard/commit/e073bed97097784623b548fa46f5284da2ac75b3))
* **ci:** grant caller permissions to deploy-serverless in release workflow ([#547](https://github.com/wishboards/wishboard/issues/547)) ([8ac206a](https://github.com/wishboards/wishboard/commit/8ac206af442a15fb9f5b19d039a1957beb61df51))
* resolve Sonar code smells, type deprecations, and workflow security permissions ([#545](https://github.com/wishboards/wishboard/issues/545)) ([37228a4](https://github.com/wishboards/wishboard/commit/37228a44b324ebdb00f96af5d5967e37527c2863))

## [1.32.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.32.0...wishboard-v1.32.1) (2026-10-14)


### Bug Fixes

* **api:** support /api/docs, /api-docs, and SPA hash routes on serverless deploy ([#541](https://github.com/wishboards/wishboard/issues/541)) ([84b9654](https://github.com/wishboards/wishboard/commit/84b9654f283babbc57f6f8f84b8f90892a76aeb7))

## [1.32.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.31.0...wishboard-v1.32.0) (2026-10-14)


### Features

* **api:** document full API surface across all domains and align mode-specific metrics ([#540](https://github.com/wishboards/wishboard/issues/540)) ([69cc5d0](https://github.com/wishboards/wishboard/commit/69cc5d01e321e01cc03c603946cc2642bdeb7f91))
* **validation:** wire Zod validation middleware into Express routes ([#536](https://github.com/wishboards/wishboard/issues/536)) ([fd72a1b](https://github.com/wishboards/wishboard/commit/fd72a1b64f6139ff12478136c7a1b6b547992a65))


### Bug Fixes

* **api:** inline OpenAPI spec in Scalar configuration and proxy /api-docs in Vite ([#538](https://github.com/wishboards/wishboard/issues/538)) ([39a6142](https://github.com/wishboards/wishboard/commit/39a6142d4337f314396f6c5a0aec4ea34bd72cad))
* **docs:** align OpenAPI specification with authentic server endpoints and security schemes ([#539](https://github.com/wishboards/wishboard/issues/539)) ([8b3f02b](https://github.com/wishboards/wishboard/commit/8b3f02bc24a51dbb2c56048d87b353a3bea39b8f))

## [1.31.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.30.1...wishboard-v1.31.0) (2026-10-14)


### Features

* **api:** implement OpenAPI specification and Scalar interactive docs ([#534](https://github.com/wishboards/wishboard/issues/534)) ([80add12](https://github.com/wishboards/wishboard/commit/80add12c3d177e30eff7615e8701e0a115bb6ff9))

## [1.30.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.30.0...wishboard-v1.30.1) (2026-10-12)


### Bug Fixes

* **router:** rewrite friendly url paths to hash routes on entry ([#528](https://github.com/wishboards/wishboard/issues/528)) ([999a36f](https://github.com/wishboards/wishboard/commit/999a36f0246b1686cac104990127337bd6ff98b7))

## [1.30.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.29.2...wishboard-v1.30.0) (2026-10-12)


### Features

* **kiosk:** suppress kiosk mode toggle on mobile screens and narrow viewports ([#522](https://github.com/wishboards/wishboard/issues/522)) ([461f292](https://github.com/wishboards/wishboard/commit/461f292f2102ed1b6af59e8905a5da90455f15df))


### Bug Fixes

* **stickers:** bundle split profile yaml in serverless and align scanner overlay ([#525](https://github.com/wishboards/wishboard/issues/525)) ([92d9180](https://github.com/wishboards/wishboard/commit/92d918007ab59633a4607efe0db25df4d1c2a91b))

## [1.29.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.29.1...wishboard-v1.29.2) (2026-10-12)


### Code Refactoring

* resolve SonarCloud cognitive complexity and code smell warnings ([15de97a](https://github.com/wishboards/wishboard/commit/15de97a86d8dab9504766c69eec593c56c63ee79))

## [1.29.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.29.0...wishboard-v1.29.1) (2026-10-11)


### Code Refactoring

* **client:** resolve remaining hook warnings to reach zero lint warnings ([3060dde](https://github.com/wishboards/wishboard/commit/3060ddef5bb7a9bfa9c48a86a663e02955a2c4b1)), closes [#511](https://github.com/wishboards/wishboard/issues/511)

## [1.29.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.28.0...wishboard-v1.29.0) (2026-10-11)


### Features

* **kiosk:** add serverless demo showcase sidebar and full-screen toggle ([#508](https://github.com/wishboards/wishboard/issues/508)) ([c38526b](https://github.com/wishboards/wishboard/commit/c38526bb6c5e7d9a83e37d9a2b43099648d332ed))

## [1.28.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.27.1...wishboard-v1.28.0) (2026-10-11)


### Features

* **kiosk:** enhance kiosk display with split layout, persistent QR, contrast, and scaling ([#504](https://github.com/wishboards/wishboard/issues/504)) ([74bc099](https://github.com/wishboards/wishboard/commit/74bc09951017336b7692ee8391669bac626c0b56))

## [1.27.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.27.0...wishboard-v1.27.1) (2026-10-11)


### Bug Fixes

* remove admin button from desktop header navigation ([#498](https://github.com/wishboards/wishboard/issues/498)) ([10c388c](https://github.com/wishboards/wishboard/commit/10c388c5a8b51af3569f1ebb7c3bdeb79be2e02c))

## [1.27.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.26.0...wishboard-v1.27.0) (2026-10-11)


### Features

* **kiosk:** trigger captive portal onboarding on Wi-Fi connection ([#495](https://github.com/wishboards/wishboard/issues/495)) ([83cdbcf](https://github.com/wishboards/wishboard/commit/83cdbcf92861efe0aef1f11a176181cf979ddec8))
* **poster:** streamline poster to single QR code for captive portal onboarding ([#497](https://github.com/wishboards/wishboard/issues/497)) ([6ded184](https://github.com/wishboards/wishboard/commit/6ded184ded28971b0084542a02ac7e8ba86abcda))

## [1.26.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.25.2...wishboard-v1.26.0) (2026-10-11)


### Features

* remove admin button and navigation from all screens ([#480](https://github.com/wishboards/wishboard/issues/480)) ([738297f](https://github.com/wishboards/wishboard/commit/738297ff207f8d394c6f46b26b3d958e6d763015))


### Bug Fixes

* ensure kiosk setup scripts are fully idempotent ([#483](https://github.com/wishboards/wishboard/issues/483)) ([9ccb9bf](https://github.com/wishboards/wishboard/commit/9ccb9bfa2d19325d9e0da81475a934edaa60c1e3))
* harden kiosk deployment, cert paths, and log limits ([#479](https://github.com/wishboards/wishboard/issues/479)) ([81b96c9](https://github.com/wishboards/wishboard/commit/81b96c9c1f9db0e674a964a1c43fc06d3687e835))
* properly instantiate Tesseract worker in processCardImage ([#482](https://github.com/wishboards/wishboard/issues/482)) ([1c049bf](https://github.com/wishboards/wishboard/commit/1c049bfc03eb729b2f19fed1996d0990b99f36d0))

## [1.25.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.25.1...wishboard-v1.25.2) (2026-10-09)


### Bug Fixes

* 🔒 bump matching-engine and patch npm vulnerabilities ([#477](https://github.com/wishboards/wishboard/issues/477)) ([6400974](https://github.com/wishboards/wishboard/commit/640097477c903a366047c370a98e0055a344ada7))

## [1.25.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.25.0...wishboard-v1.25.1) (2026-10-07)


### Bug Fixes

* address multiple SonarCloud code quality issues ([bb98726](https://github.com/wishboards/wishboard/commit/bb9872671697c99bcb92a6e7ddcd93c741dbf158))

## [1.25.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.24.5...wishboard-v1.25.0) (2026-10-07)


### Dependencies

* Rollup of dependency, security, and toolchain updates:
  * **testing:** upgrade `vitest` and `@vitest/coverage-v8` to 5.0.3 ([#468](https://github.com/wishboards/wishboard/issues/468))
  * **security:** patch `proxy-addr` to 2.0.8 (CVE-2026-90711) and `source-map-js` to 1.2.2 (CVE-2026-93749) ([#463](https://github.com/wishboards/wishboard/issues/463), [#466](https://github.com/wishboards/wishboard/issues/466))
  * **stryker:** upgrade `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` to 10.0.0 ([#449](https://github.com/wishboards/wishboard/issues/449))
  * **server:** bump `morgan` to 1.12.1 and `multer` to 2.4.0 ([#466](https://github.com/wishboards/wishboard/issues/466))
  * **aws-sdk:** bump `@aws-sdk/client-ssm` from 3.1095.0 to 3.1123.0 ([#456](https://github.com/wishboards/wishboard/issues/456))
  * **eslint:** bump `eslint-plugin-react-refresh` from 0.5.4 to 0.5.5 ([#454](https://github.com/wishboards/wishboard/issues/454))
  * **toolchain:** bump `globals` from 17.9.0 to 17.13.0 ([#452](https://github.com/wishboards/wishboard/issues/452))
  * **build:** bump `svgo` ([#457](https://github.com/wishboards/wishboard/issues/457))
  * **actions:** bump `SonarSource/sonarqube-scan-action` to 8.3.0 ([#460](https://github.com/wishboards/wishboard/issues/460)) and `aws-actions/configure-aws-credentials` to 6.3.0 ([#458](https://github.com/wishboards/wishboard/issues/458))
  * **transitive:** rollup updates for `moment`, `qs`, `undici`, `fflate`, `ip-address`, `node-releases`, `smol-toml` ([#463](https://github.com/wishboards/wishboard/issues/463), [#466](https://github.com/wishboards/wishboard/issues/466))


### Miscellaneous Chores

* release 1.25.0 ([#465](https://github.com/wishboards/wishboard/issues/465)) ([e24883f](https://github.com/wishboards/wishboard/commit/e24883f00d90750e1a5225c0cf90820363ee0140))

## [1.24.5](https://github.com/wishboards/wishboard/compare/wishboard-v1.24.4...wishboard-v1.24.5) (2026-10-06)


### Bug Fixes

* **build:** update NotoColorEmoji URL and prevent stream leak on failed download ([5de7604](https://github.com/wishboards/wishboard/commit/5de76046ffcea61de251eed9d7de38fe00fdfab2))
* **socket:** await socket.join and socket.leave promises ([5de7604](https://github.com/wishboards/wishboard/commit/5de76046ffcea61de251eed9d7de38fe00fdfab2))

## [1.24.4](https://github.com/wishboards/wishboard/compare/wishboard-v1.24.3...wishboard-v1.24.4) (2026-08-11)


### Bug Fixes

* **devcontainer:** repair /tmp permissions on container start ([#438](https://github.com/wishboards/wishboard/issues/438)) ([74967c4](https://github.com/wishboards/wishboard/commit/74967c45097cee6f65d9236de7182422c44acf5c))
* **docs:** set Astro base so the published site resolves, and remove the Starlight scaffold ([#431](https://github.com/wishboards/wishboard/issues/431)) ([7e777d0](https://github.com/wishboards/wishboard/commit/7e777d0f2f918ec899afcf9a4035a9931f496515))

## [1.24.3](https://github.com/wishboards/wishboard/compare/wishboard-v1.24.2...wishboard-v1.24.3) (2026-08-11)


### Bug Fixes

* **cli:** anchor samconfig override keys on a token boundary ([#374](https://github.com/wishboards/wishboard/issues/374)) ([8d507f8](https://github.com/wishboards/wishboard/commit/8d507f8825c72b0223b6463f57842d6a5c653e42))
* **docs:** rename forking_guide to forking-guide to match the sidebar slug ([#428](https://github.com/wishboards/wishboard/issues/428)) ([cc77073](https://github.com/wishboards/wishboard/commit/cc77073bef3bbc8bc1234521deb9a854c065198d))
* **docs:** repair literal \n escapes in generated Starlight frontmatter ([#427](https://github.com/wishboards/wishboard/issues/427)) ([387d2e8](https://github.com/wishboards/wishboard/commit/387d2e82f2a4ce4a96bfe410e3d01b960d4b1e12))
* escape regex special characters in serverless CLI commands ([#401](https://github.com/wishboards/wishboard/issues/401)) ([0e61d3b](https://github.com/wishboards/wishboard/commit/0e61d3bf095849a02cdbfdbadd4c1375c072ce25))


### Performance Improvements

* batch rules seeding to prevent N+1 query issue ([#410](https://github.com/wishboards/wishboard/issues/410)) ([7ce0fd4](https://github.com/wishboards/wishboard/commit/7ce0fd44f732b46c95b88fec4ba8eaa262903ca8))
* **db:** batch rules reset in the CLI to remove N+1 inserts ([#414](https://github.com/wishboards/wishboard/issues/414)) ([917c6c5](https://github.com/wishboards/wishboard/commit/917c6c5875cc0c6a8c02468baf99ee4a7c86ada9))
* fix N+1 query in admin rules reset ([#412](https://github.com/wishboards/wishboard/issues/412)) ([1efdc88](https://github.com/wishboards/wishboard/commit/1efdc880390a20e7fe1c3b25840a25fe82767ff1))

## [1.24.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.24.1...wishboard-v1.24.2) (2026-08-09)


### Bug Fixes

* allow sts:TagSession in OIDC deployer role for GitHub Actions ([44dff18](https://github.com/wishboards/wishboard/commit/44dff1808d63b7ba2678911397df01e737001cf1))
* allow unique repository IDs in OIDC subject claims ([86775d2](https://github.com/wishboards/wishboard/commit/86775d20b3cb12c025ba72fcf5d6b0e649c55c7d))
* set log groups explicitly with retention period ([ea14201](https://github.com/wishboards/wishboard/commit/ea142019ddce6d76c5e5d9bc7625cf5471087851))

## [1.24.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.24.0...wishboard-v1.24.1) (2026-08-09)


### Bug Fixes

* remove unused EFS and EC2 permissions from OIDC role ([#394](https://github.com/wishboards/wishboard/issues/394)) ([e51f02f](https://github.com/wishboards/wishboard/commit/e51f02f4b1dcfeca203dc5cff10ef1853f80f611))

## [1.24.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.23.1...wishboard-v1.24.0) (2026-08-07)


### Features

* profile-driven demo seeder and profile yaml decomposition ([#345](https://github.com/wishboards/wishboard/issues/345)) ([710e1b8](https://github.com/wishboards/wishboard/commit/710e1b8260567b9536a609cd0674ce4a2639eb37))


### Bug Fixes

* ⚡ address N+1 query issue during legacy SQLite migration ([#366](https://github.com/wishboards/wishboard/issues/366)) ([aed5915](https://github.com/wishboards/wishboard/commit/aed5915d42470d49830ea58123c62196cc6c18f2))
* **cli:** 🔒 prevent command injection in kiosk remote cleanup ([b14eb27](https://github.com/wishboards/wishboard/commit/b14eb27cc08a6146a553a130b8b235b49177e23d))
* **cli:** escape dynamic regex keys in serverless.js ([30c7b55](https://github.com/wishboards/wishboard/commit/30c7b55e60ab2605b06afee4d541da138fde4306))
* eliminate sql injection vulnerability in wishes API by using json_each ([#354](https://github.com/wishboards/wishboard/issues/354)) ([4c89954](https://github.com/wishboards/wishboard/commit/4c899547027ac3527530a62f4baa8428175a5fd5))
* **security:** 🔒 Fix SQL injection vulnerability in wishes filters using json_each ([#361](https://github.com/wishboards/wishboard/issues/361)) ([2b60f37](https://github.com/wishboards/wishboard/commit/2b60f37362127d49ef40e339cdea1c6c271d3e5f))
* support separate yaml files for organization ([710e1b8](https://github.com/wishboards/wishboard/commit/710e1b8260567b9536a609cd0674ce4a2639eb37))


### Performance Improvements

* optimize N+1 query in admin rules seeding ([#353](https://github.com/wishboards/wishboard/issues/353)) ([c8a8b16](https://github.com/wishboards/wishboard/commit/c8a8b16e41bed570f009d2aeda70d47993a820a1))
* optimize N+1 query in wish exclusions import⚡ ([#351](https://github.com/wishboards/wishboard/issues/351)) ([f277ff0](https://github.com/wishboards/wishboard/commit/f277ff0b6ed8f066c69c125757dd481796c546de))

## [1.23.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.23.0...wishboard-v1.23.1) (2026-08-02)


### Bug Fixes

* **ci:** mark event_profile and mode inputs optional in deploy-serverless workflow_call ([#342](https://github.com/wishboards/wishboard/issues/342)) ([4978b01](https://github.com/wishboards/wishboard/commit/4978b01b8f80ceb9858dbbe3312e7a74c210fa41))

## [1.23.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.22.2...wishboard-v1.23.0) (2026-08-02)


### Features

* extract rules engine to standalone @wishboards/matching-engine package ([#337](https://github.com/wishboards/wishboard/issues/337)) ([b2e6946](https://github.com/wishboards/wishboard/commit/b2e6946104418de4a7c6ddec7a004c8e54078d45))

## [1.22.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.22.1...wishboard-v1.22.2) (2026-08-01)


### Bug Fixes

* **types:** add targeted comment for Listener any array in useWebSocket ([#328](https://github.com/wishboards/wishboard/issues/328)) ([46ee04f](https://github.com/wishboards/wishboard/commit/46ee04f32e0d749610a5e9b8a7796b75ea757d8e))

## [1.22.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.22.0...wishboard-v1.22.1) (2026-07-31)


### Bug Fixes

* **ci:** add GitHub Pages permissions to Stryker test job and document setup ([#323](https://github.com/wishboards/wishboard/issues/323)) ([9d1be3e](https://github.com/wishboards/wishboard/commit/9d1be3e445c5bf3353311e84c3fa61ceabab48e4))

## [1.22.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.21.1...wishboard-v1.22.0) (2026-07-28)


### Features

* generalize per-view WebSocket subscriptions to wish:* ([#305](https://github.com/wishboards/wishboard/issues/305)) ([eb11a8f](https://github.com/wishboards/wishboard/commit/eb11a8fdf8ddf985edcdaa2a25af6fe343d3866e)), closes [#191](https://github.com/wishboards/wishboard/issues/191)

## [1.21.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.21.0...wishboard-v1.21.1) (2026-07-26)


### Bug Fixes

* **admin:** improve CloudWatch log line parsing and level assignment in serverless mode ([#299](https://github.com/wishboards/wishboard/issues/299)) ([4061c16](https://github.com/wishboards/wishboard/commit/4061c16c233c5d4200e947541b90dfc5df8f0e44))
* **ci:** harden node.js CI workflow permissions, dependencies, and action SHAs ([#303](https://github.com/wishboards/wishboard/issues/303)) ([10a2283](https://github.com/wishboards/wishboard/commit/10a2283e1772938e945d8e72ee5d0977291ba65b))
* **kiosk:** write NODE_ENV=development to .env in dual mode ([#300](https://github.com/wishboards/wishboard/issues/300)) ([6ed5f74](https://github.com/wishboards/wishboard/commit/6ed5f746088f9fe1e47e55e57ff13a326f92dba7))

## [1.21.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.20.1...wishboard-v1.21.0) (2026-07-25)


### Features

* **serverless:** support section-aware samconfig environment profiles and --config-env ([#275](https://github.com/wishboards/wishboard/issues/275)) ([666d5ca](https://github.com/wishboards/wishboard/commit/666d5ca22c79de43582fcffe3f5aa680e56b2289))


### Bug Fixes

* **ci:** extract installed playwright version from package.json for exact browser cache keying ([#297](https://github.com/wishboards/wishboard/issues/297)) ([0793af3](https://github.com/wishboards/wishboard/commit/0793af37d77d4d81db343dbbada77a9b73e8d8d0))
* **ci:** make playwright install step idempotent to handle browser cache miss on version updates ([#298](https://github.com/wishboards/wishboard/issues/298)) ([b469eb9](https://github.com/wishboards/wishboard/commit/b469eb9c02d1693fb0aa87879c62703b7af4c0d1))
* **kiosk:** pin libsql-server to v0.24.32 and fix Dockerfile module resolution ([#286](https://github.com/wishboards/wishboard/issues/286)) ([6f9a5a7](https://github.com/wishboards/wishboard/commit/6f9a5a7c7519d9ede9914f484790b118f2218303))

## [1.20.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.20.0...wishboard-v1.20.1) (2026-07-23)


### Bug Fixes

* **kiosk:** prevent node container from hijacking sqld data directory permissions ([#271](https://github.com/wishboards/wishboard/issues/271)) ([3c5bce7](https://github.com/wishboards/wishboard/commit/3c5bce7b1f38d991b8013f0363a1efd0dfd2b974))

## [1.20.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.19.0...wishboard-v1.20.0) (2026-07-21)


### Features

* **profiles:** decouple configuration and styles into event profiles ([#263](https://github.com/wishboards/wishboard/issues/263)) ([#269](https://github.com/wishboards/wishboard/issues/269)) ([34ce629](https://github.com/wishboards/wishboard/commit/34ce6290d11b78b058b9ecc8b3dc5ab73ce7c54a))
* Refactor to domain-driven JSON attributes ([#264](https://github.com/wishboards/wishboard/issues/264)) ([418f70a](https://github.com/wishboards/wishboard/commit/418f70aa46b9ffb95c63114aa157f58d7ab7ba1f))


### Bug Fixes

* **aws:** remove duplicate DomainValidationOptions entry for wildcard certs ([#267](https://github.com/wishboards/wishboard/issues/267)) ([948ee64](https://github.com/wishboards/wishboard/commit/948ee64d9ccb458c7928095c022754a4ab3cf170))

## [1.19.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.18.1...wishboard-v1.19.0) (2026-07-18)


### Features

* **rules:** add exclusion rule type for write-time conflict prevention ([#217](https://github.com/wishboards/wishboard/issues/217)) ([#258](https://github.com/wishboards/wishboard/issues/258)) ([2ff6207](https://github.com/wishboards/wishboard/commit/2ff6207d6d7c7bffbc27ba03d0c55d57a156d989))

## [1.18.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.18.0...wishboard-v1.18.1) (2026-07-16)


### Bug Fixes

* **serverless:** cache static fonts with long-lived max-age ([7ac353d](https://github.com/wishboards/wishboard/commit/7ac353ded94660e89c1fb725910785a3a77592d0))

## [1.18.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.17.1...wishboard-v1.18.0) (2026-07-16)


### Features

* **kiosk:** switch database named volume to host bind mount ([#145](https://github.com/wishboards/wishboard/issues/145)) ([#245](https://github.com/wishboards/wishboard/issues/245)) ([48b90b6](https://github.com/wishboards/wishboard/commit/48b90b61da1b255bb16a6825c616d6f98e5ef620))

## [1.17.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.17.0...wishboard-v1.17.1) (2026-07-16)


### Bug Fixes

* **lint:** resolve unexpected any and redundant ts-ignore warnings ([#242](https://github.com/wishboards/wishboard/issues/242)) ([a78b278](https://github.com/wishboards/wishboard/commit/a78b2782aa0b77a682fc2030bb89d97ca75e4db1))
* **lint:** resolve warnings and any types in passphrase.test.ts ([#244](https://github.com/wishboards/wishboard/issues/244)) ([8e7f807](https://github.com/wishboards/wishboard/commit/8e7f807c34cbeb2e53423aeb9ad4d892643a4684))

## [1.17.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.16.1...wishboard-v1.17.0) (2026-07-16)


### Features

* add reset-rules support for serverless and kiosk deployments ([#235](https://github.com/wishboards/wishboard/issues/235)) ([c01cfac](https://github.com/wishboards/wishboard/commit/c01cfacee2b740965056635cb82a3de49a7a6bd7))
* **aws:** adopt S3 account-regional namespaces and automate bucket migration ([#237](https://github.com/wishboards/wishboard/issues/237)) ([537359d](https://github.com/wishboards/wishboard/commit/537359decca5a464da6ad7669d70408728498047))

## [1.16.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.16.0...wishboard-v1.16.1) (2026-07-14)


### Bug Fixes

* **aws:** grant SSM parameter read permission to GitHub OIDC role ([#226](https://github.com/wishboards/wishboard/issues/226)) ([84145f2](https://github.com/wishboards/wishboard/commit/84145f28fed87607fc17770b98b0812fbc01bb51))
* expand default role rules ([#233](https://github.com/wishboards/wishboard/issues/233)) ([3d68e7b](https://github.com/wishboards/wishboard/commit/3d68e7b2efcc8551c31cddd773b73e4db24b5697))
* wrap loadWishes and loadHiddenWishes in useCallback to resolve stale-closure risk ([#231](https://github.com/wishboards/wishboard/issues/231)) ([8a2af08](https://github.com/wishboards/wishboard/commit/8a2af085aaece151cde356feabae168fd259e1bc))


### Performance Improvements

* compress and cache static assets on Pi Nginx and S3 ([#229](https://github.com/wishboards/wishboard/issues/229)) ([6dce355](https://github.com/wishboards/wishboard/commit/6dce3550a8c930d4b7115211e039fb5df4ac269b))

## [1.16.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.15.1...wishboard-v1.16.0) (2026-07-13)


### Features

* migrate SVG icons to Noto emoji font and optimize card layouts ([453b53e](https://github.com/wishboards/wishboard/commit/453b53ebe90ecd9f111ae52843fd49469bb56c53))
* superimpose card action overlays, add unread wishmail badges, and mask passphrase inputs ([453b53e](https://github.com/wishboards/wishboard/commit/453b53ebe90ecd9f111ae52843fd49469bb56c53))


### Bug Fixes

* resolve kiosk and serverless visual popup/URL bugs ([#221](https://github.com/wishboards/wishboard/issues/221)) ([ddfa5e5](https://github.com/wishboards/wishboard/commit/ddfa5e50092554f0045add730d6f5445b6ee0a76)), closes [#196](https://github.com/wishboards/wishboard/issues/196) [#197](https://github.com/wishboards/wishboard/issues/197)


### Performance Improvements

* move password hashing off the event loop ([#157](https://github.com/wishboards/wishboard/issues/157)) ([#223](https://github.com/wishboards/wishboard/issues/223)) ([f6e299e](https://github.com/wishboards/wishboard/commit/f6e299ec46d84b0e98aea8da90a9655dff511f73))

## [1.15.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.15.0...wishboard-v1.15.1) (2026-07-12)


### Miscellaneous Chores

* force release v1.15.1 ([#215](https://github.com/wishboards/wishboard/issues/215)) ([393f4ca](https://github.com/wishboards/wishboard/commit/393f4ca69a218323ffc85cf5349413b3f16bc76f))

## [1.15.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.14.1...wishboard-v1.15.0) (2026-07-12)


### Features

* implement CLI token, wish exclusions, SVG kiosk icons & suggestion flags ([#212](https://github.com/wishboards/wishboard/issues/212)) ([57e7ff3](https://github.com/wishboards/wishboard/commit/57e7ff37a29c19f2c9a82037c72f332c05629cc1))


### Bug Fixes

* **cli:** redact secrets from --dry-run echo + shell-lint (S8689) ([#210](https://github.com/wishboards/wishboard/issues/210)) ([7da4c2c](https://github.com/wishboards/wishboard/commit/7da4c2cab7d10c2f6bf48629c66f09d8fbc63af8))

## [1.14.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.14.0...wishboard-v1.14.1) (2026-07-11)


### Bug Fixes

* **kiosk:** --reset-rules resets only the DB rules, not images/whole DB ([#194](https://github.com/wishboards/wishboard/issues/194)) ([#204](https://github.com/wishboards/wishboard/issues/204)) ([fcb5e63](https://github.com/wishboards/wishboard/commit/fcb5e6327e83634269a70c3eb9172fc56eb22d2d))
* **kiosk:** resolve poster + Wi-Fi popup domain at runtime, not build time ([#202](https://github.com/wishboards/wishboard/issues/202)) ([0ad074c](https://github.com/wishboards/wishboard/commit/0ad074ce45867151983b72b933257481a5d2ea77))
* **matching:** unspecified orientation must not match everyone ([#199](https://github.com/wishboards/wishboard/issues/199)) ([#203](https://github.com/wishboards/wishboard/issues/203)) ([e4acccf](https://github.com/wishboards/wishboard/commit/e4acccf15075ffb8e7073cc866349a5e79a89ac6))

## [1.14.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.13.0...wishboard-v1.14.0) (2026-07-11)


### Features

* **realtime:** admin-only, subscribed sys:log WebSocket channel ([#189](https://github.com/wishboards/wishboard/issues/189)) ([#190](https://github.com/wishboards/wishboard/issues/190)) ([3378575](https://github.com/wishboards/wishboard/commit/33785754a1d3e074dd6122b59ce706ad1b695226))
* **rules:** store matching rules in the DB, seeded from bundled defaults ([#188](https://github.com/wishboards/wishboard/issues/188)) ([#193](https://github.com/wishboards/wishboard/issues/193)) ([9218bea](https://github.com/wishboards/wishboard/commit/9218beab96c56a3ea0a97d2c6bf773d5c4a1c65b))


### Bug Fixes

* **admin-ui:** surface admin load failures + drop dead sessions to login ([#184](https://github.com/wishboards/wishboard/issues/184)) ([a302faa](https://github.com/wishboards/wishboard/commit/a302faa849ab5daeb84be46deea41bc8de81a6e4))

## [1.13.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.12.2...wishboard-v1.13.0) (2026-07-11)


### Features

* **serverless:** migrate DB to Turso, remove VPC/EFS, fix real-time ([#136](https://github.com/wishboards/wishboard/issues/136)) ([#187](https://github.com/wishboards/wishboard/issues/187)) ([d15b256](https://github.com/wishboards/wishboard/commit/d15b256d609e3610930afa8546a4147f37af8602))


### Bug Fixes

* **admin:** 401 for dead sessions, block self-delete, no-store admin responses ([#183](https://github.com/wishboards/wishboard/issues/183)) ([883970e](https://github.com/wishboards/wishboard/commit/883970e4778323538b84fcf247b4dac668e683a8))
* **kiosk:** repair dual-mode Wi-Fi AP (ap0 missing, unmanaged, channel-unpinned) ([#172](https://github.com/wishboards/wishboard/issues/172)) ([fc96e93](https://github.com/wishboards/wishboard/commit/fc96e9388ff4ea3288cc3ebfc0dc3a29231a5c42))
* **realtime:** stop the sys:log broadcast feedback loop + fail-fast PostToConnection ([#186](https://github.com/wishboards/wishboard/issues/186)) ([a74fcaa](https://github.com/wishboards/wishboard/commit/a74fcaa1b159c884ec824409d37fa31ed35bb597))
* **serverless:** make WebSocket real-time work through CloudFront (websocket-mgr was never invoked) ([#185](https://github.com/wishboards/wishboard/issues/185)) ([13feb8e](https://github.com/wishboards/wishboard/commit/13feb8ea589c4a93a3b6aedf5c3e8b923b3ea010))
* **sonar:** green the quality gate and enforce it in CI ([#164](https://github.com/wishboards/wishboard/issues/164)) ([#182](https://github.com/wishboards/wishboard/issues/182)) ([5d06375](https://github.com/wishboards/wishboard/commit/5d06375d051bb70be4d1fe6f610b310664ef5ab5))

## [1.12.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.12.1...wishboard-v1.12.2) (2026-07-09)


### Bug Fixes

* **client:** add a pinned-wish-card favicon ([#170](https://github.com/wishboards/wishboard/issues/170)) ([3dd2bd9](https://github.com/wishboards/wishboard/commit/3dd2bd9d1990cc0930b135b5fd8269f7414ae67e))
* **serverless:** parse escaped-quote samconfig overrides; guard blank domain ([#160](https://github.com/wishboards/wishboard/issues/160)) ([51141f6](https://github.com/wishboards/wishboard/commit/51141f6cfd86573dce033cd62db93355a2fdf860))

## [1.12.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.12.0...wishboard-v1.12.1) (2026-07-08)


### Bug Fixes

* **kiosk:** make the Pi container DB deployment work (pin sqld, offline pulls, remote-PRAGMA crash) ([#144](https://github.com/wishboards/wishboard/issues/144)) ([36fdbd3](https://github.com/wishboards/wishboard/commit/36fdbd360bfdfd08cd3253cb669db50b3b047348))


### Performance Improvements

* lazy-load opencv/cardProcessor so it isn't fetched on page load ([#141](https://github.com/wishboards/wishboard/issues/141)) ([138391c](https://github.com/wishboards/wishboard/commit/138391c2c2c77524db624548c48a782d6e8e6ac2)), closes [#140](https://github.com/wishboards/wishboard/issues/140)

## [1.12.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.11.0...wishboard-v1.12.0) (2026-07-08)


### Features

* graceful JSON error handling for API writes + friendly client retry ([#138](https://github.com/wishboards/wishboard/issues/138)) ([ae8bcdf](https://github.com/wishboards/wishboard/commit/ae8bcdf7066846bf6cab9181b00b8b87681a8513))
* migrate kiosk commands to unified wishboard CLI ([#139](https://github.com/wishboards/wishboard/issues/139)) ([9baf478](https://github.com/wishboards/wishboard/commit/9baf478035cef4efca8fc605d28a66630b7426e6))


### Bug Fixes

* **db:** set busy_timeout + guard against WAL on EFS; ADR for serverless DB ([#135](https://github.com/wishboards/wishboard/issues/135)) ([fe9ea90](https://github.com/wishboards/wishboard/commit/fe9ea90f6d426bef009cadd6fafe30bd1e2d5ac9))

## [1.11.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.10.1...wishboard-v1.11.0) (2026-07-02)


### Features

* enforce lint, type-check, format, and secret scanning in CI ([#101](https://github.com/wishboards/wishboard/issues/101)) ([e1b607e](https://github.com/wishboards/wishboard/commit/e1b607e6d213cf21cb538129499495f3036a52c2))
* migrate serverless deploy/destroy to unified wishboard CLI ([#118](https://github.com/wishboards/wishboard/issues/118)) ([1b08d0a](https://github.com/wishboards/wishboard/commit/1b08d0a0c00ed49c4d01003c4498d13707be91d0))


### Bug Fixes

* **deps:** override qs to ^6.15.2 to resolve DoS advisory ([#103](https://github.com/wishboards/wishboard/issues/103)) ([932696d](https://github.com/wishboards/wishboard/commit/932696d3636782b8515874dec0916c6d1f0b22a9))
* make husky prepare cross-platform (Windows cmd has no 'true') ([#117](https://github.com/wishboards/wishboard/issues/117)) ([0679570](https://github.com/wishboards/wishboard/commit/06795708f09addf7a47e547b3c8dc5521f700c6e))

## [1.10.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.10.0...wishboard-v1.10.1) (2026-07-01)

### Bug Fixes

- proxy /images path in vite.config.ts for local dev mode ([77f5abf](https://github.com/wishboards/wishboard/commit/77f5abf9c2c79e258e89d7e472026ceae189cc2a))
- render image wishes correctly without borders, padding, or OCR text fallback ([77f5abf](https://github.com/wishboards/wishboard/commit/77f5abf9c2c79e258e89d7e472026ceae189cc2a))
- resolve OpenCV client-side loading and initialization error ([77f5abf](https://github.com/wishboards/wishboard/commit/77f5abf9c2c79e258e89d7e472026ceae189cc2a))

## [1.10.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.9.2...wishboard-v1.10.0) (2026-07-01)

### Features

- introduce unified deployment cli and migrate oidc scripts ([#97](https://github.com/wishboards/wishboard/issues/97)) ([8276d1b](https://github.com/wishboards/wishboard/commit/8276d1b193abb44694d4c2cea8eeb95fe0a48a23))

## [1.9.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.9.1...wishboard-v1.9.2) (2026-07-01)

### Bug Fixes

- clean up and improve consistency of system logs ([#94](https://github.com/wishboards/wishboard/issues/94)) ([210060d](https://github.com/wishboards/wishboard/commit/210060de2d6c96f0beadb1d4600530522bbf552f))
- extract card processor utility and fix upload flow ([#96](https://github.com/wishboards/wishboard/issues/96)) ([e1cace5](https://github.com/wishboards/wishboard/commit/e1cace54eacd25992d687d7026441fcbc8b3e06f))

## [1.9.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.9.0...wishboard-v1.9.1) (2026-06-29)

### Bug Fixes

- enable deployment from GitLab runners ([#92](https://github.com/wishboards/wishboard/issues/92)) ([e1efaff](https://github.com/wishboards/wishboard/commit/e1efaffd9a7098ff2a5f87f4d37b71e46399d2d7))
- query API and WebSocket log groups in parallel, remove invalid filter pattern ([fbd8609](https://github.com/wishboards/wishboard/commit/fbd860931e41bb7a4b26785c5ecc18d34a208ceb))
- seed default rules on EFS if existing rules file is empty or invalid ([#93](https://github.com/wishboards/wishboard/issues/93)) ([6b54587](https://github.com/wishboards/wishboard/commit/6b545870e1041b4938ca8b2061ae905f56f30caf))

## [1.9.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.8.1...wishboard-v1.9.0) (2026-06-28)

### Features

- replace express-status-monitor with native Recharts dashboards ([#89](https://github.com/wishboards/wishboard/issues/89)) ([5b0d532](https://github.com/wishboards/wishboard/commit/5b0d532f1c08b2a36801dee8df77214dd624d20d))

## [1.8.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.8.0...wishboard-v1.8.1) (2026-06-27)

### Bug Fixes

- isolate rules test files to prevent EBUSY locks during parallel runs ([11cf822](https://github.com/wishboards/wishboard/commit/11cf8227df3697b1eb734c0163dd1f1d71e0ead1))

## [1.8.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.7.1...wishboard-v1.8.0) (2026-06-27)

### Features

- add AWS serverless deployment target with full functional parity ([#75](https://github.com/wishboards/wishboard/issues/75)) ([3811772](https://github.com/wishboards/wishboard/commit/38117725879081a124d57ebb7162777d31a7716e))

## [1.7.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.7.0...wishboard-v1.7.1) (2026-06-26)

### Bug Fixes

- address Stryker dry-run failure and IDE lint ([65c6b15](https://github.com/wishboards/wishboard/commit/65c6b15563e26771c45f7995c8ffc418f768a2c7))
- align stryker html report output path with workflow upload path ([#74](https://github.com/wishboards/wishboard/issues/74)) ([53437a9](https://github.com/wishboards/wishboard/commit/53437a9b58ac53b85bc26ab52402dd2830911f77))

## [1.7.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.6.0...wishboard-v1.7.0) (2026-06-24)

### Features

- handwritten wish image uploads with client-side OCR ([#68](https://github.com/wishboards/wishboard/issues/68)) ([2289521](https://github.com/wishboards/wishboard/commit/228952102a6f68eb7fc9f814f1f41a933939fc3d))
- migrate application to Docker Compose and libsql database ([#71](https://github.com/wishboards/wishboard/issues/71)) ([525ddda](https://github.com/wishboards/wishboard/commit/525ddda089a11bf38bd722cba09e578589f80310))

### Bug Fixes

- stryker action configuration and vitest segfault ([#69](https://github.com/wishboards/wishboard/issues/69)) ([a67f50c](https://github.com/wishboards/wishboard/commit/a67f50c95524f7ad795e74eb603f1d9e8b1f55fc))

## [1.6.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.5.0...wishboard-v1.6.0) (2026-06-21)

### Features

- improve admin dashboard user delete modal and demo seeder ([c868942](https://github.com/wishboards/wishboard/commit/c868942b3e8f8dce7a67e3a11ab1b71ed2801fe5))

### Bug Fixes

- conditionally render demo seeder based on runtime backend environment ([c868942](https://github.com/wishboards/wishboard/commit/c868942b3e8f8dce7a67e3a11ab1b71ed2801fe5))
- run entrypoint as root to fix volume permissions before dropping to node user ([c868942](https://github.com/wishboards/wishboard/commit/c868942b3e8f8dce7a67e3a11ab1b71ed2801fe5))

## [1.5.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.4.3...wishboard-v1.5.0) (2026-06-20)

### Features

- automate pull request preview image generation and cleanup using GitHub Actions ([ac03f19](https://github.com/wishboards/wishboard/commit/ac03f19f33db1d86ec581c98a593e96f65f15ce0))

### Bug Fixes

- resolve Dockerfile security hotspots by applying explicit permissions and non-root users ([ac03f19](https://github.com/wishboards/wishboard/commit/ac03f19f33db1d86ec581c98a593e96f65f15ce0))
- simplify negated boolean expression in AuthContext ([ac03f19](https://github.com/wishboards/wishboard/commit/ac03f19f33db1d86ec581c98a593e96f65f15ce0))
- update delete user modal to use correct kiosk CSS classes ([ac03f19](https://github.com/wishboards/wishboard/commit/ac03f19f33db1d86ec581c98a593e96f65f15ce0))

## [1.4.3](https://github.com/wishboards/wishboard/compare/wishboard-v1.4.2...wishboard-v1.4.3) (2026-06-19)

### Bug Fixes

- **docker:** explicitly rebuild better-sqlite3 for security ([a9c6932](https://github.com/wishboards/wishboard/commit/a9c69322c11df15f12f958afd01425f3dc339dd9))

## [1.4.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.4.1...wishboard-v1.4.2) (2026-06-19)

### Bug Fixes

- **docker:** support native better-sqlite3 bindings for arm64 ([42fcc6d](https://github.com/wishboards/wishboard/commit/42fcc6da9c24f37dbd23ca03a9df6506a2ace20b))

## [1.4.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.4.0...wishboard-v1.4.1) (2026-06-19)

### Bug Fixes

- add arm64 arch and modify docker compose ([728a064](https://github.com/wishboards/wishboard/commit/728a064f03ba663c43c489ba95e3adc91861e2e5))

## [1.4.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.3.0...wishboard-v1.4.0) (2026-06-19)

### Features

- implement advanced match criteria toggle and deactivation UI ([360550f](https://github.com/wishboards/wishboard/commit/360550f48e652169886721e3061fd528d38bf926))
- implement advanced match criteria toggle and deactivation UI ([6a40f97](https://github.com/wishboards/wishboard/commit/6a40f97ee84b1771f5cdc6c72a22bcb08c976cb8))

### Bug Fixes

- container start failure from missing javascript file copy ([809b3d5](https://github.com/wishboards/wishboard/commit/809b3d5f46c483b6eace96223af025627b30dc0e))
- correct getByText test matcher for wishes count split by tags ([358603e](https://github.com/wishboards/wishboard/commit/358603ea8eba3f72d3f624125bd8b3da2c7d8bfe))
- correct log tailing ([fa142cf](https://github.com/wishboards/wishboard/commit/fa142cf3c2f1eb8f11761c83a3981ec8ac7575ad))
- ensure tests pass with real timers ([d167b65](https://github.com/wishboards/wishboard/commit/d167b650814ad25cc5effc903029be0d3885295e))
- refactor users.js to fix sonarqube duplication limit ([d3552d9](https://github.com/wishboards/wishboard/commit/d3552d94977d28a6d4a5c4193162c83f12607a67))
- resolve markdown and dockerfile linting warnings ([cc25aed](https://github.com/wishboards/wishboard/commit/cc25aed996b733827e4e1daad6166c7584e3167c))

## [1.3.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.2.4...wishboard-v1.3.0) (2026-06-19)

### Features

- display app version on About page ([57320c2](https://github.com/wishboards/wishboard/commit/57320c25a75d23e46c16cacbe1034cf03169d1d7))

### Bug Fixes

- extract PosterPage inline styles to resolve linter errors ([57320c2](https://github.com/wishboards/wishboard/commit/57320c25a75d23e46c16cacbe1034cf03169d1d7))
- resolve sonar warnings in logger.js and WiFiQrCode.tsx ([57320c2](https://github.com/wishboards/wishboard/commit/57320c25a75d23e46c16cacbe1034cf03169d1d7))

## [1.2.4](https://github.com/wishboards/wishboard/compare/wishboard-v1.2.3...wishboard-v1.2.4) (2026-06-18)

### Bug Fixes

- improve documentation and add poster generator ([5d8aedc](https://github.com/wishboards/wishboard/commit/5d8aedc3a04cea0ad36cee57e7ec4f797a06fea4))
- SonarCloud issues: cognitive complexity, accessibility, and types ([#43](https://github.com/wishboards/wishboard/issues/43)) ([e54fa6e](https://github.com/wishboards/wishboard/commit/e54fa6e997575547d12edd2923046b76ff84c288))

## [1.2.3](https://github.com/wishboards/wishboard/compare/wishboard-v1.2.2...wishboard-v1.2.3) (2026-06-18)

### Bug Fixes

- remove bookworm/openbox support ([1415c54](https://github.com/wishboards/wishboard/commit/1415c548bfdb405a7c76f2b4157b8446d73a72fd))

## [1.2.2](https://github.com/wishboards/wishboard/compare/wishboard-v1.2.1...wishboard-v1.2.2) (2026-06-18)

### Bug Fixes

- correct socket config on remote pi ([0c973b3](https://github.com/wishboards/wishboard/commit/0c973b37a10abb590f3cafbe83fa461fdcc32da7))
- read version from package.json instead of standalone file ([9191770](https://github.com/wishboards/wishboard/commit/9191770491c9ad3f6315fadaf1a47e3b20dfa70f))
- use concurrently in dev mode ([12106dc](https://github.com/wishboards/wishboard/commit/12106dc98b3ce8f6275616f8f901721877ed6d0c))

## [1.2.1](https://github.com/wishboards/wishboard/compare/wishboard-v1.2.0...wishboard-v1.2.1) (2026-06-17)

### Bug Fixes

- dockerignore data folder and sanitize release tags ([2ab5d7f](https://github.com/wishboards/wishboard/commit/2ab5d7fa44276f492462ad5b5613775589cdbc48))
- kiosk version update ([8352fbe](https://github.com/wishboards/wishboard/commit/8352fbe587897be0f11a35b292291d867e1c407b))

## [1.2.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.1.0...wishboard-v1.2.0) (2026-06-17)

### Features

- isolate container within dedicated wishboard rootless docker daemon ([5735319](https://github.com/wishboards/wishboard/commit/5735319062a7c8889c79b7fa4b411d9c1b2d6f5c))

## [1.1.0](https://github.com/wishboards/wishboard/compare/wishboard-v1.0.0...wishboard-v1.1.0) (2026-06-17)

### Features

- migrate raspberry pi deployment scripts to use docker ([e0aafd7](https://github.com/wishboards/wishboard/commit/e0aafd79303416090cc254150bd013d903c14fc7))

### Bug Fixes

- correctly extract tag name for docker metadata ([7bf9c21](https://github.com/wishboards/wishboard/commit/7bf9c219c5eba60f56b9264853a8be833c6928d8))

## 1.0.0 (2026-06-17)

### 🚀 Features

- **Initial Stable Release:** First major release of Wishboard, an offline-first wish board designed for conventions and local deployment.
- **Kiosk & Display Modes:** Dedicated tablet/kiosk views for wish entry and a rotating big-screen display for active wishes.
- **Identity-Aware Matchmaking:** Advanced search system supporting explicit and implicit matching based on gender, orientation, and role.
- **Mobile-First UI & Continuity:** Touch-friendly interface with QR code integration for secure cross-device session transfers.
- **Admin Dashboard:** Built-in tools for reviewing flagged content, viewing live logs, managing users, and monitoring system metrics.
- **Raspberry Pi Deployment:** Automated deployment scripts for setting up secure, locked-down Chromium Wayland kiosks on Raspberry Pi.

## Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
