# Font licences

Self-hosted fonts for ward themes (src/lib/theme.ts `FONT_PAIRS`; spec
docs/superpowers/specs/2026-12-01-wardforward-ward-themes-design.md). Served from the app host at
`/assets/fonts/<file>`, so a themed page loads no font from any other site.

Every file is the **latin** subset, **normal** style, copied unchanged from the
`@fontsource/<family>` npm package named below (`files/<family>-latin-<weight>-normal.woff2`,
renamed `<family>-<weight>.woff2`). The packages are not dependencies of WardForward; to refresh a
file, `npm pack @fontsource/<family>@<version>` and copy it again.

Every family is licensed under the **SIL Open Font License, Version 1.1** (full text below). The
fonts are redistributed unmodified; none is sold on its own.

| Family | Files | Used by | Licence | Source package | Copyright notice (as shipped in the package) |
|---|---|---|---|---|---|
| Gelasio | gelasio-400.woff2, gelasio-700.woff2 | Classic (headings and text) | SIL OFL 1.1 | `@fontsource/gelasio` 5.3.0 | Copyright 2022 The Gelasio Project Authors (https://github.com/SorkinType/Gelasio) |
| Playfair Display | playfair-display-700.woff2 | Elegant (headings) | SIL OFL 1.1 | `@fontsource/playfair-display` 5.3.0 | Copyright 2017 The Playfair Display Project Authors (https://github.com/clauseggers/Playfair-Display), with Reserved Font Name "Playfair Display". |
| Source Serif 4 | source-serif-4-400.woff2, source-serif-4-700.woff2 | Elegant (text) | SIL OFL 1.1 | `@fontsource/source-serif-4` 5.3.1 | Google Inc. (upstream: Adobe Source Serif, github.com/adobe-fonts/source-serif, Reserved Font Name “Source”) |
| Cormorant Garamond | cormorant-garamond-700.woff2 | Garamond (headings) | SIL OFL 1.1 | `@fontsource/cormorant-garamond` 5.3.0 | Copyright 2015 The Cormorant Project Authors (github.com/CatharsisFonts/Cormorant) |
| EB Garamond | eb-garamond-400.woff2, eb-garamond-700.woff2 | Garamond (text) | SIL OFL 1.1 | `@fontsource/eb-garamond` 5.3.0 | Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12) |
| Montserrat | montserrat-700.woff2 | Modern (headings) | SIL OFL 1.1 | `@fontsource/montserrat` 5.3.0 | Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat) |
| Inter | inter-400.woff2, inter-700.woff2 | Modern (text) | SIL OFL 1.1 | `@fontsource/inter` 5.3.0 | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) |
| Nunito | nunito-800.woff2 | Friendly (headings) | SIL OFL 1.1 | `@fontsource/nunito` 5.3.0 | Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito) |
| Nunito Sans | nunito-sans-400.woff2, nunito-sans-700.woff2 | Friendly (text) | SIL OFL 1.1 | `@fontsource/nunito-sans` 5.3.0 | Copyright 2016 The Nunito Sans Project Authors (https://github.com/Fonthausen/NunitoSans) |

## SIL Open Font License, Version 1.1

```text
-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
