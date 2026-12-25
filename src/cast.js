// Which portrait a bird wears, and the band of sound its own song lives in (roughly, in Hz). Bands only steer the beak; they never decide who is heard.
const BAND = { robin: [2200, 8500], blackbird: [1500, 4500], blackcap: [1800, 6500], bluebird: [1600, 4200], baltimoreoriole: [1400, 4000], bluetit: [3500, 9000], cardinal: [1500, 5500], chaffinch: [2000, 7000], chiffchaff: [3000, 7000], cuckoo: [400, 1100], goldfinch: [2500, 8000], greatspotted: [900, 5500], greattit: [2800, 7500], greenfinch: [2200, 6000], housesparrow: [2000, 6500], jay: [1200, 5000], mockingbird: [1400, 6000], nuthatch: [1500, 4500], songthrush: [1700, 6500], starling: [1000, 7500], woodpigeon: [300, 900], wren: [3000, 9000], carolinawren: [1500, 4800], songsparrow: [2200, 7500], americanrobin: [1500, 4200], redwinged: [1500, 5500], bluejay: [1400, 5500], chickadee: [2500, 7500], mourningdove: [350, 1000], americangoldfinch: [2500, 7500] };
export const band = (id, shade) => (shade ? [1000, 9000] : BAND[id]) || [1500, 8000];
const SHAPES = [[/pigeon|dove/i, 'woodpigeon'], [/woodpecker|flicker|sapsucker|wryneck/i, 'greatspotted'], [/crow|raven|rook|jackdaw|magpie|jay|nutcracker/i, 'jay'], [/cuckoo|owl|hawk|falcon|kestrel|buzzard|eagle|kite|harrier|gull|tern/i, 'cuckoo'], [/starling|grackle|cowbird|blackbird/i, 'starling'], [/thrush|robin|fieldfare|redwing|veery|ouzel/i, 'songthrush'], [/nuthatch|creeper/i, 'nuthatch'], [/wren\b/i, 'wren'], [/titmouse|chickadee|\btit\b/i, 'greattit'], [/warbler|chiff|vireo|flycatcher|kinglet|crest|gnatcatcher|parula|redstart|whitethroat|pewee|phoebe/i, 'chiffchaff'], [/finch|siskin|redpoll|crossbill|serin|linnet|grosbeak/i, 'chaffinch']];
export class Cast {
  constructor(birds) { this.birds = birds; this.bySci = new Map(Object.entries(birds).map(([id, b]) => [b.sci, id])); }
  // portrait if we have one; otherwise a plain cut-out in a roughly right shape
  of(sci, name) {
    const id = this.bySci.get(sci); if (id) return { id, shade: false };
    return { id: this.bySci.get([...this.bySci.keys()].find((s) => s.split(' ')[0] === sci.split(' ')[0])) || SHAPES.find(([re]) => re.test(name))?.[1] || 'housesparrow', shade: true };
  }
}
