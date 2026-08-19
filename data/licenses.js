// licenses.js — the license options the picker offers. Pure data.
// `id` matches the SPDX identifier where one exists. `shield` is the label
// shown on the shields.io license badge. `blurb` is the one-line summary the
// generated README shows under the License heading.

export const LICENSES = [
  {
    id: 'MIT',
    label: 'MIT License',
    shield: 'MIT',
    color: 'green',
    blurb: 'This project is licensed under the MIT License — free to use, modify, and distribute with attribution.',
  },
  {
    id: 'Apache-2.0',
    label: 'Apache License 2.0',
    shield: 'Apache_2.0',
    color: 'blue',
    blurb: 'This project is licensed under the Apache License 2.0, which includes an express grant of patent rights.',
  },
  {
    id: 'GPL-3.0',
    label: 'GNU GPLv3',
    shield: 'GPLv3',
    color: 'blue',
    blurb: 'This project is licensed under the GNU General Public License v3.0 — derivative works must also be open source.',
  },
  {
    id: 'AGPL-3.0',
    label: 'GNU AGPLv3',
    shield: 'AGPLv3',
    color: 'blue',
    blurb: 'This project is licensed under the GNU Affero GPLv3 — network use counts as distribution.',
  },
  {
    id: 'BSD-3-Clause',
    label: 'BSD 3-Clause',
    shield: 'BSD_3--Clause',
    color: 'orange',
    blurb: 'This project is licensed under the BSD 3-Clause License.',
  },
  {
    id: 'MPL-2.0',
    label: 'Mozilla Public License 2.0',
    shield: 'MPL_2.0',
    color: 'brightgreen',
    blurb: 'This project is licensed under the Mozilla Public License 2.0 — file-level copyleft.',
  },
  {
    id: 'Unlicense',
    label: 'The Unlicense',
    shield: 'Unlicense',
    color: 'blue',
    blurb: 'This project is released into the public domain under The Unlicense.',
  },
  {
    id: 'none',
    label: 'No license / proprietary',
    shield: '',
    color: '',
    blurb: 'All rights reserved. This project is not currently licensed for reuse.',
  },
];
