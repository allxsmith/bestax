# [2.0.0](https://github.com/allxsmith/bestax/compare/%40allxsmith%2Fbestax-forms%401.6.1...%40allxsmith%2Fbestax-forms%402.0.0) (2027-01-01)

### Features

* **bestax-forms:** bind the bestax-bulma controls and drop their doubles ([8466f34](https://github.com/allxsmith/bestax/commit/8466f34d0b0fbbea3519ef04f4ec0c196a53e09d)), closes [#2911](https://github.com/allxsmith/bestax/issues/2911)

### BREAKING CHANGES

* **bestax-forms:** `FormInput` and the other `Form<Control>` components are
  removed. Use the bestax-bulma control with `bind={form.field('name')}`, and
  pass `rules`, `defaultValue`, `shouldUnregister` and `disabled` as the second
  argument of `form.field`. bestax-bulma 5.103.0 or later is needed.

## [1.6.1](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-forms@1.6.0...@allxsmith/bestax-forms@1.6.1) (2026-12-28)


### Bug Fixes

* **bestax-forms:** leave the controls' bind prop off the bound controls ([0fbec00](https://github.com/allxsmith/bestax/commit/0fbec006d4712ff2629c85b3da73514c66e8ff9a))

# [1.6.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-forms@1.5.1...@allxsmith/bestax-forms@1.6.0) (2026-12-24)


### Features

* **bestax-forms:** add FormMultiDateInput, the bound MultiDateInput ([d72acba](https://github.com/allxsmith/bestax/commit/d72acba23800e83f1e11e9aaee5588d7a759785d)), closes [#2911](https://github.com/allxsmith/bestax/issues/2911)

## [1.5.1](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-forms@1.5.0...@allxsmith/bestax-forms@1.5.1) (2026-12-24)


### Bug Fixes

* **bestax-forms:** keep a valid field with red of its own from reading as invalid ([5a1164a](https://github.com/allxsmith/bestax/commit/5a1164a3a6352008203d69c99e18d1d1f777e12c)), closes [#2917](https://github.com/allxsmith/bestax/issues/2917)

# [1.5.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-forms@1.4.0...@allxsmith/bestax-forms@1.5.0) (2026-12-24)


### Features

* **bestax-forms:** add FormTimeRangeInput, the bound TimeRangeInput ([d208f6a](https://github.com/allxsmith/bestax/commit/d208f6ab3bea1b164697002e701e81f63152033c)), closes [#2911](https://github.com/allxsmith/bestax/issues/2911)

# [1.4.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-forms@1.3.0...@allxsmith/bestax-forms@1.4.0) (2026-12-24)


### Features

* **bestax-forms:** add FormTimeGrid, the bound TimeGrid ([7a87c88](https://github.com/allxsmith/bestax/commit/7a87c887cc1df6f8cc6565112a131c1dc757a82e)), closes [#2911](https://github.com/allxsmith/bestax/issues/2911)

# [1.3.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-forms@1.2.0...@allxsmith/bestax-forms@1.3.0) (2026-12-23)


### Bug Fixes

* **bestax-forms:** put FormDropzone's default files back on a reset button ([b262f64](https://github.com/allxsmith/bestax/commit/b262f64a0ab6acbc3117bb4a64d7187485f2ac6d))
* **bestax-forms:** read only an aria-invalid of true as an error on FormNumberinput ([b1e0264](https://github.com/allxsmith/bestax/commit/b1e02645566ad98c1ce93c7f76997adca6a97cfd))
* **bestax-forms:** report a first color pick once, with the form updated before onChangeEnd ([181db0f](https://github.com/allxsmith/bestax/commit/181db0f538385b751fe32727c0506e52641c76b8))
* **bestax-forms:** say FormSlider marks both thumbs invalid in a range ([46c162f](https://github.com/allxsmith/bestax/commit/46c162f73faae36f5fa779c1705945217dd39acc))
* **bestax-forms:** take black as an answer on an empty FormColorPicker ([a8e57ec](https://github.com/allxsmith/bestax/commit/a8e57ec9e35f691c975a732833e167efaa896790))


### Features

* **bestax-forms:** add FormNumberinput, FormSlider and FormRate ([62b434c](https://github.com/allxsmith/bestax/commit/62b434ce780533d4be0484816fea9fa2c6535a5c))
* **bestax-forms:** add stories and type tests for the number controls ([42876df](https://github.com/allxsmith/bestax/commit/42876dfe2684ecf3a686ba683c03e4ae284c4d87))
* **bestax-forms:** add stories for the bound color, tag and file controls ([7f41f0c](https://github.com/allxsmith/bestax/commit/7f41f0c6fb04cef76cb3928f4866201dedbf76cb))
* **bestax-forms:** add the bound color, tag and file controls ([90d564a](https://github.com/allxsmith/bestax/commit/90d564a53e7a4256ffded3b214969b5ba76dc14d))
* **bestax-forms:** add the bound date, date range, time and date-time inputs ([945b290](https://github.com/allxsmith/bestax/commit/945b290c953aa27e1b0413891761fe96e3c51a33))
* **bestax-forms:** let a bound number be cleared ([c5e70ff](https://github.com/allxsmith/bestax/commit/c5e70ffaadfab5b4c943a19623c8f06e0d0027ad))

# [1.2.0](https://github.com/allxsmith/bestax/compare/@allxsmith/bestax-forms@1.1.0...@allxsmith/bestax-forms@1.2.0) (2026-12-23)


### Bug Fixes

* **bestax-forms:** ask for bestax-bulma 5.93 ([2277336](https://github.com/allxsmith/bestax/commit/2277336982ba91d277f3570e1a2214e541dcdccc)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** hand the form a custom element itself ([c3309ae](https://github.com/allxsmith/bestax/commit/c3309ae3cd2a39bdff00e4ccd947d047a4adeae2)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** hold a picker's value through two resets, and read an empty Combobox as one ([37469d6](https://github.com/allxsmith/bestax/commit/37469d610b989f4cb14491d2e7e3fa85b53c2099)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** keep a bound TreeSelect or Cascader's value through a form reset ([b2778cb](https://github.com/allxsmith/bestax/commit/b2778cb5a51178cc7023588c15c893ffa3ff8c44)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** say when FormTreeSelect, FormCascader and FormCombobox are touched ([37485c4](https://github.com/allxsmith/bestax/commit/37485c4362bb2fece98b8975b7e3c2f3693f7693)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)


### Features

* **bestax-forms:** add FormCheckbox, FormCheckboxCard and FormSwitch ([5e6e5b2](https://github.com/allxsmith/bestax/commit/5e6e5b2e5b093e7e774c68dba9d3a30d5c8c50df)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** add FormCheckboxes, FormRadios and FormCombobox ([0e29f1c](https://github.com/allxsmith/bestax/commit/0e29f1caa22eb4658e88258d3e1139637cc77a06)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** add FormSelect, FormTreeSelect and FormCascader ([6e51af6](https://github.com/allxsmith/bestax/commit/6e51af6743b94e4eb10b73334dad0366ee954c72)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** add stories for the choice controls ([b0af341](https://github.com/allxsmith/bestax/commit/b0af341d695e73d56b67b0d477a1318d85ddb749)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** find the select by its role in its story ([abd82d3](https://github.com/allxsmith/bestax/commit/abd82d35707100c78ed43d1aad92c63bb158b39d)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** focus a control whose ref holds the element around it ([bd5c25c](https://github.com/allxsmith/bestax/commit/bd5c25c491d709eabfb135921b6c3e58da9f8369)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** leave a reset button to Form in the choice controls ([d8be2ef](https://github.com/allxsmith/bestax/commit/d8be2efd4e3db2e02427bed6b1d10f5be5eb29f7)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** name the coerced number type FormSelect takes ([ccf6ae4](https://github.com/allxsmith/bestax/commit/ccf6ae4bfd3e3ba5ffc54f0413ff8657bcd5f258)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** say how an enum field starts with nothing picked ([3b348c3](https://github.com/allxsmith/bestax/commit/3b348c3a773a20b979d38a4a9619c1ada5e68bec)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)
* **bestax-forms:** say when a picker's own focus moves mark the field touched ([2f52df7](https://github.com/allxsmith/bestax/commit/2f52df71880dda21798c52a293a1dd36d5a62845)), closes [#2953](https://github.com/allxsmith/bestax/issues/2953)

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
