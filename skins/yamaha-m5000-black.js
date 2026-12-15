import { yamahaM5000 } from './_yamaha-m5000.js';

const colors = {
  needle: '#ff6a52', ink: '#f4efe6', base: '#f6f2ea',
  panel: [[0, '#101011'], [.5, '#0a0a0b'], [1, '#060607']], texA: .3,
  frame: '#0c0d0d', frameTop: [[0, '#2f3433'], [.25, '#434947'], [1, '#2c2f2d']], frameBot: [[0, '#2b2e2d'], [.45, '#4c5250'], [.9, '#454a48'], [1, '#2a2d2c']],
  face: [[0, '#090a09'], [1, '#090a09']], faceTexA: .12,
  lightMode: 'lighter', grain: 1, edgeLight: .4, stripLight: .2,
  light: [[0, 'rgb(88,56,31)'], [.03, 'rgb(102,64,34)'], [.1, 'rgb(90,60,34)'], [.17, 'rgb(75,52,30)'],
    [.25, 'rgb(59,42,25)'], [.4, 'rgb(53,38,23)'], [.55, 'rgb(43,31,20)'], [.72, 'rgb(30,19,12)'], [1, 'rgb(29,18,11)']],
  edge: '#6f5c38', edgeHot: '226,178,104', side: 'rgba(190,150,110,.45)',
  ledge: [[0, 'rgba(74,77,73,0)'], [.12, 'rgba(78,80,76,.95)'], [.3, 'rgba(54,56,53,.95)'], [.68, 'rgba(40,42,40,.95)'], [.78, 'rgba(20,21,19,.97)'], [1, 'rgba(16,16,14,.97)']],
  ledgeLight: .5, ledgeLine: 'rgba(190,140,70,.5)',
  ring: [[0, 'rgba(120,116,106,.55)'], [.22, 'rgba(176,164,142,.75)'], [.42, '#fff3da'], [.62, '#fff6e4'], [.8, '#f0cf94'], [1, '#fff0d2']], ringGlow: 'rgba(255,165,80,.7)',
  capTop: 'rgba(24,24,23,.75)', capLow: 'rgba(30,31,30,.45)', spark: '255,224,165', sparkGlow: 'rgba(255,160,70,.8)'
};

export default yamahaM5000({ name: 'Yamaha M-5000 (black)', order: 20, colors });
