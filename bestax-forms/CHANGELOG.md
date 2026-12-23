# [1.1.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-forms@1.0.0...@allxsmith/bestax-forms@1.1.0) (2026-12-23)


### Bug Fixes

* **bestax-forms:** disable a bound control's field in the form inside a disabled Fieldset ([c7a8e13](https://github.com/allxsmith/bestax/commit/c7a8e1389db46d4214e8c8811963e8e19e25ca6f))
* **bestax-forms:** drop the stale note that Autocomplete reads no defaultValue ([46ed941](https://github.com/allxsmith/bestax/commit/46ed9415db470d05f14a57f996efb917b242f91f))
* **bestax-forms:** say a disabled Fieldset wins over a bound control's own disabled ([de2d8da](https://github.com/allxsmith/bestax/commit/de2d8daaad0e2d2df680d6c6d468ab0a3d10b1d4))
* **bestax-forms:** say a form with a schema still reads rules.deps ([6dc218b](https://github.com/allxsmith/bestax/commit/6dc218baf038039d81fc37e0b56487b439ba32b0))
* **bestax-forms:** say what a schema does with a disabled bound field ([c79ac6a](https://github.com/allxsmith/bestax/commit/c79ac6a549c246fcba09fec005b37de18511db40))
* **bestax-forms:** say which rules a form with a schema still reads ([fbbd6c2](https://github.com/allxsmith/bestax/commit/fbbd6c268112b1b575e5a6b26bb4e03bf4cb8c9c))


### Features

* **bestax-forms:** add FormInput and FormPinInput, the first bound controls ([4883454](https://github.com/allxsmith/bestax/commit/4883454096afa7775caaa81f6d5914d54a1d4599))
* **bestax-forms:** add FormTextArea, FormPasswordInput and FormAutocomplete ([0405266](https://github.com/allxsmith/bestax/commit/04052664bf956e1b0841e7c0897d7b275be31362))
* **bestax-forms:** add stories for FormInput and FormPinInput ([3f39400](https://github.com/allxsmith/bestax/commit/3f394002ba008ac1866d6ac612c1d4b5a4e88f86))
* **bestax-forms:** add stories for FormTextArea, FormPasswordInput and FormAutocomplete ([38fd486](https://github.com/allxsmith/bestax/commit/38fd486158d4a7399962422d5a26f01c6633bdfa))

# 1.0.0 (2026-12-23)


### Bug Fixes

* **bestax-forms:** answer only the form's own submit and reset, and reset after the browser ([af6f40d](https://github.com/allxsmith/bestax/commit/af6f40d2abba1d8dd942419c5972ff4b5d6b58a2))
* **bestax-forms:** ask for React Hook Form 7.88 and read NODE_ENV safely ([5c15ce3](https://github.com/allxsmith/bestax/commit/5c15ce330d72942b9e9fed7dc3b40884423597ee))
* **bestax-forms:** correct what the rules and onInvalid TSDoc say ([31ebc39](https://github.com/allxsmith/bestax/commit/31ebc39450823954addd80dd44016aa0b89a3a9b))
* **bestax-forms:** don't take a setValue after onReset for the form's own reset ([13cb361](https://github.com/allxsmith/bestax/commit/13cb361faec4e4d72e7d5c4d98f680dfeeadbe65))
* **bestax-forms:** leave React Hook Form's own reset to its options ([2a91600](https://github.com/allxsmith/bestax/commit/2a916003021b7154c608bbe8b100d3e97da6c02d))
* **bestax-forms:** let a disabled Fieldset win over a field's own disabled ([9534ec5](https://github.com/allxsmith/bestax/commit/9534ec5696d157aba4d1e7611ddcfe23ea30f3b1))
* **bestax-forms:** read a nested error whose field is named ref or types ([8937ca1](https://github.com/allxsmith/bestax/commit/8937ca15a15d4b3373d53840c4055c966528fb0a))
* **bestax-forms:** reset the form's values with a native reset ([7a73a61](https://github.com/allxsmith/bestax/commit/7a73a61f06d8307c44591e8d41b91ec096cf0e8b))
* **bestax-forms:** say when a reset from code reaches onReset ([e292f07](https://github.com/allxsmith/bestax/commit/e292f076c2c77c489a3c319bdc420a6a67eaf41f))
* **bestax-forms:** skip a field its Fieldset disables, and name a FormSubmit with no form ([a636b87](https://github.com/allxsmith/bestax/commit/a636b87bb7d6aabad302f19021584e70ce05c27a))


### Features

* **bestax-forms:** add stories, the color helpers on Form and the package guides ([122e08d](https://github.com/allxsmith/bestax/commit/122e08dedd72a1d9a254c52616bdabfe4be8efa5))
* **bestax-forms:** add the package with useForm, Form, FormField and FormSubmit ([2168574](https://github.com/allxsmith/bestax/commit/21685743720d50e13ae414210a6ffc18cb87a781))
