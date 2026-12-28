/* Redesenho próprio a partir da planta publicada (link em "fonte"), em 25/12/2026. Metros. Formato em ../LEIA-ME.md.
   "medidas" e "area" só trazem o que está escrito na fonte. */
(window.PLANTAS = window.PLANTAS || {})['biosphere-conceito'] = {
  id: "biosphere-conceito",
  nome: "Biosphere, 40,08 m², 1 suíte",
  tipologia: "1 suíte",
  fonte: {nome:'MeMude, Biosphere Conceito, 1 suíte',portal:true,url:'https://www.memude.com.br/fortaleza/aldeota/biosphere-conceito/',imagem:'https://www.memude.com.br/wp-content/uploads/2025/01/planta-4008m-apto-1-suite.webp',consultado_em:'2026-12-25'},
  sem_medidas: "areas",
  area_com_paredes: true,
  area_privativa: 40.08,
  norte: null,
  pe_direito: null,
  observacao: "A planta não mostra as folhas das portas: aqui elas aparecem só como passagem. A do quarto parece ser de correr.",
  paredes: [
    {de:[0,0],ate:[0,2.162],esp:0.284},
    {de:[0.023,2.162],ate:[0.023,7.614],esp:0.202},
    {de:[0.142,0.11],ate:[5.163,0.11],esp:0.092,tipo:'guarda-corpo'},
    {de:[5.04,0.605],ate:[5.04,2.011],esp:0.293},
    {de:[5.081,2.011],ate:[5.081,7.614],esp:0.165},
    {de:[0.124,1.235],ate:[2.561,1.235],esp:0.087},
    {de:[2.531,1.278],ate:[2.531,5.654],esp:0.069},
    {de:[2.566,2.261],ate:[4.998,2.261],esp:0.078},
    {de:[0.124,5.081],ate:[1.484,5.081],esp:0.082},
    {de:[1.448,5.122],ate:[1.448,5.562],esp:0.073},
    {de:[1.411,5.608],ate:[2.497,5.608],esp:0.092},
    {de:[1.484,5.654],ate:[1.484,7.614],esp:0.147},
    {de:[0.124,7.564],ate:[4.998,7.564],esp:0.101}
  ],
  pilares: [
    [4.893,0.27,5.163,0.605],
    [4.893,2.011,4.998,2.222],
    [0.124,6.629,0.454,7.514]
  ],
  portas: [
    {em:[2.531,4.559],largura:0.797,tipo:'correr',abre:[1.734,4.16]},
    {em:[0.974,5.081],largura:0.701},
    {em:[4.504,7.564],largura:0.825}
  ],
  janelas: [
    {em:[1.333,1.235],largura:1.805,tipo:'porta-vidro'},
    {em:[3.826,2.261],largura:2.117,tipo:'porta-vidro'},
    {em:[0.932,7.564],largura:0.802,tipo:'alta'}
  ],
  comodos: [
    {id:'varanda',nome:'Varanda gourmet',piso:'ceramica',externo:true,area:9.1,nota:'A área escrita é maior que o piso desenhado: ela deve incluir a borda e parte das paredes.',rotulo:[3.487,1.842],contorno:[[0.142,0.156],[5.163,0.156],[5.163,0.27],[4.893,0.27],[4.893,2.222],[2.566,2.222],[2.566,1.191],[0.142,1.191]]},
    {id:'sala',nome:'Sala de estar',piso:'ceramica',curto:'Sala',area:7.86,rotulo:[3.441,2.85],contorno:[[2.566,2.3],[4.998,2.3],[4.998,5.507],[2.566,5.507]]},
    {id:'cozinha',nome:'Cozinha',piso:'ceramica',area:6.88,nota:'Sala e cozinha são um ambiente só; a divisão entre as duas áreas é nossa.',rotulo:[2.845,6.607],contorno:[[2.566,5.507],[4.998,5.507],[4.998,7.514],[1.558,7.514],[1.558,5.654],[2.566,5.654]]},
    {id:'suite',nome:'Suíte',piso:'madeira',area:9.65,rotulo:[1.7,4.545],contorno:[[0.124,1.278],[2.497,1.278],[2.497,5.562],[1.484,5.562],[1.484,5.04],[0.124,5.04]]},
    {id:'banheiro',nome:'Banheiro da suíte',piso:'ceramica',curto:'Banheiro',area:2.77,rotulo:[0.944,6.057],contorno:[[0.124,5.122],[1.411,5.122],[1.411,7.514],[0.454,7.514],[0.454,6.629],[0.124,6.629]]}
  ],
  moveis: [
    {tipo:'planta',em:[0.619,0.712],tam:[0.74,0.75]},
    {tipo:'mesa-centro',em:[1.2,0.518],tam:[0.45,0.45]},
    {tipo:'mesa-jantar',em:[3.47,0.896],tam:[1.25,1.25],gira:90,lugares:4},
    {tipo:'bancada',em:[4.643,1.251],tam:[1.93,0.48],gira:90},
    {tipo:'escrivaninha',em:[0.392,1.881],tam:[0.94,0.52],gira:270},
    {tipo:'cadeira',em:[0.841,1.862],tam:[0.51,0.38],gira:90},
    {tipo:'tapete',em:[1.638,3.104],tam:[1.59,2.63]},
    {tipo:'cama-casal',em:[1.111,3.196],tam:[1.55,1.96],gira:270},
    {tipo:'guarda-roupa',em:[0.367,4.527],tam:[1.01,0.48],gira:270},
    {tipo:'guarda-roupa',em:[1.993,5.305],tam:[1,0.5],gira:180},
    {tipo:'painel-tv',em:[2.46,3.205],tam:[1.17,0.06],gira:90},
    {tipo:'rack-tv',em:[2.648,3.331],tam:[1.33,0.16],gira:270},
    {tipo:'tapete',em:[3.47,3.525],tam:[1.3,2.22]},
    {tipo:'mesa-centro',em:[3.427,3.427],tam:[0.64,1.06]},
    {tipo:'sofa',em:[4.549,3.619],tam:[2.29,0.86],gira:90},
    {tipo:'mesa-centro',em:[4.023,4.22],tam:[0.45,0.45]},
    {tipo:'bancada',em:[2.758,5.589],tam:[1.12,0.38],gira:270},
    {tipo:'mesa-redonda',em:[3.294,5.573],tam:[0.7,1.03]},
    {tipo:'mesa-centro',em:[3.45,5.218],tam:[0.48,0.46]},
    {tipo:'mesa-centro',em:[3.45,5.94],tam:[0.48,0.48]},
    {tipo:'tanque',em:[1.853,5.901],tam:[0.57,0.48]},
    {tipo:'armario',em:[2.355,5.901],tam:[0.41,0.48]},
    {tipo:'bancada-cozinha',em:[2.463,7.193],tam:[1.79,0.62],gira:180},
    {tipo:'geladeira',em:[3.69,7.133],tam:[0.66,0.67],gira:180},
    {tipo:'pia',em:[0.344,5.525],tam:[0.79,0.42],gira:270},
    {tipo:'vaso',em:[0.444,6.265],tam:[0.37,0.62],gira:270},
    {tipo:'box',em:[0.932,7.069],tam:[0.87,0.95],gira:270}
  ]
};
