import { yamahaM5000 } from './_yamaha-m5000.js';

const colors = {
  needle: '#f4502a', ink: '#2a2523', base: '#2c2726',
  panel: [[0, '#c3c5c7'], [.5, '#b6b8ba'], [1, '#a8aaac']], texA: 1,
  frame: '#8f9290', frameTop: [[0, '#a6a8a9'], [.25, '#bbbdbd'], [1, '#adaca6']], frameBot: [[0, '#d4d2cb'], [.45, '#e0e0dc'], [.9, '#d2d4d4'], [1, '#b4b7b8']],
  face: [[0, '#e9e3d6'], [.0915, '#ddd5c6'], [.0916, '#ab9c88'], [.13, '#bdb2a2'], [.25, '#c4bdb0'], [.6, '#c2bdb2'], [1, '#cdc7ba']], faceTexA: .7,
  lightMode: 'source-over', grain: .22, edgeLight: .5, stripLight: .5,
  light: [[0, 'rgba(255,208,150,.98)'], [.04, 'rgba(255,216,166,.98)'], [.1, 'rgba(255,217,174,.92)'], [.17, 'rgba(253,215,178,.82)'],
    [.25, 'rgba(250,213,180,.7)'], [.4, 'rgba(244,210,180,.52)'], [.55, 'rgba(238,206,172,.38)'], [.72, 'rgba(236,204,164,.32)'], [1, 'rgba(244,208,160,.45)']],
  edge: '#efe6d0', edgeHot: '255,250,236', side: 'rgba(255,248,232,.6)',
  ledge: [[0, 'rgba(236,226,206,0)'], [.12, 'rgba(246,241,230,.95)'], [.3, 'rgba(222,214,200,.95)'], [.68, 'rgba(226,219,206,.95)'], [.78, 'rgba(198,189,174,.97)'], [1, 'rgba(206,199,186,.97)']],
  ledgeLight: .4, ledgeLine: 'rgba(255,252,242,.9)',
  ring: [[0, 'rgba(226,220,206,.9)'], [.22, 'rgba(240,235,224,.95)'], [.42, '#ffffff'], [.62, '#ffffff'], [.8, '#fff6e2'], [1, '#ffffff']], ringGlow: 'rgba(214,120,48,.75)',
  capTop: 'rgba(150,148,140,.75)', capLow: 'rgba(186,186,178,.65)', spark: '255,253,244', sparkGlow: 'rgba(255,214,150,.9)'
};

export default yamahaM5000({ name: 'Yamaha M-5000 (silver)', order: 10, colors });
