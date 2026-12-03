import gate from './gate.js';
import prologue from './prologue.js';
import thinkofme from './thinkofme.js';
import mirror from './mirror.js';
import lakeS from './lake.js';
import lair from './lair.js';
import roof from './roof.js';
import fall from './fall.js';
import masquerade from './masquerade.js';
import finale from './finale.js';
import backstage from './backstage.js';
import office from './office.js';
import stable from './stable.js';
import cell from './cell.js';

export const SCENES = [gate, prologue, thinkofme, mirror, lakeS, lair, roof, fall, masquerade, finale, backstage, office, stable, cell];
export const BY_ID = SCENES.reduce((o, s) => { o[s.id] = s; return o; }, {});
