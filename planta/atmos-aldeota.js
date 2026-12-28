/* Redesenho próprio a partir da planta publicada (link em "fonte"), em 25/12/2026. Metros. Formato em ../LEIA-ME.md.
   "medidas" e "area" só trazem o que está escrito na fonte. */
(window.PLANTAS = window.PLANTAS || {})['atmos-aldeota'] = {
  id: "atmos-aldeota",
  nome: "Atmos, 64,07 m², 2 suítes",
  tipologia: "Coluna 2, opção A",
  fonte: {nome:'J. Simões, Atmos Aldeota, coluna 2, opção A',url:'https://jsimoes.com.br/imovel/atmos-aldeota',imagem:'https://jsimoes.com.br/thumb/0/0/VGzu1Z18I53m4042.jpg',consultado_em:'2026-12-25'},
  sem_medidas: "total",
  area_privativa: 64.07,
  norte: 72,
  norte_origem: "tirada da rosa dos ventos da planta do andar e acertada pela direção da Rua Vicente Leite no mapa. A varanda da coluna 2 fica para o leste. Pode variar alguns graus.",
  pe_direito: null,
  observacao: "As portas estão fechadas no desenho; para que lado elas abrem é suposição.",
  paredes: [
    {de:[0,0.074],ate:[8.269,0.074],esp:0.149},
    {de:[0.08,0],ate:[0.08,7.748],esp:0.16},
    {de:[8.195,0],ate:[8.195,7.748],esp:0.149},
    {de:[1.554,0.149],ate:[1.554,2.714],esp:0.106},
    {de:[0,2.666],ate:[2.81,2.666],esp:0.096},
    {de:[2.767,2.618],ate:[2.767,6.662],esp:0.085},
    {de:[5.428,0],ate:[5.428,6.662],esp:0.085},
    {de:[5.47,1.426],ate:[8.12,1.426],esp:0.085},
    {de:[0,6.588],ate:[8.269,6.588],esp:0.149},
    {de:[0.16,7.668],ate:[8.12,7.668],esp:0.16,tipo:'guarda-corpo'}
  ],
  pilares: [
    [0.16,5.417,0.319,6.513],
    [7.908,5.364,8.12,6.513],
    [0.16,0.149,0.319,1.054],
    [7.141,0.149,8.12,0.341]
  ],
  portas: [
    {em:[4.789,0.074],largura:0.958,abre:[5.268,1.032]},
    {em:[1.112,2.666],largura:0.649,abre:[1.437,2.017]},
    {em:[5.923,1.426],largura:0.649,abre:[5.598,0.777]},
    {em:[2.767,3.778],largura:0.766,abre:[2.001,3.395]},
    {em:[5.428,3.06],largura:0.862,abre:[6.29,3.491]}
  ],
  janelas: [
    {em:[0.937,0.074],largura:0.596,tipo:'alta'},
    {em:[2.725,0.074],largura:0.788,tipo:'alta'},
    {em:[1.453,6.588],largura:1.266},
    {em:[4.103,6.588],largura:2.373,tipo:'porta-vidro'},
    {em:[6.795,6.588],largura:1.16}
  ],
  comodos: [
    {id:'cozinha',nome:'Cozinha e jantar',piso:'ceramica',curto:'Cozinha',nota:'Cozinha, jantar e estar são um ambiente só; a divisão entre as áreas é nossa.',rotulo:[4.651,0.968],contorno:[[1.607,0.149],[5.385,0.149],[5.385,2.618],[1.607,2.618]]},
    {id:'sala',nome:'Sala de estar',piso:'ceramica',curto:'Sala',rotulo:[4.119,3.31],contorno:[[2.81,2.618],[5.385,2.618],[5.385,6.513],[2.81,6.513]]},
    {id:'suite-1',nome:'Suíte principal',piso:'madeira',curto:'Suíte principal',rotulo:[6.62,2.884],contorno:[[5.47,1.469],[8.12,1.469],[8.12,5.364],[7.908,5.364],[7.908,6.513],[5.47,6.513]]},
    {id:'banheiro-1',nome:'Banheiro da suíte principal',piso:'ceramica',curto:'Banheiro',rotulo:[6.673,1.022],contorno:[[5.47,0.149],[7.141,0.149],[7.141,0.341],[8.12,0.341],[8.12,1.384],[5.47,1.384]]},
    {id:'suite-2',nome:'Suíte 2',piso:'madeira',rotulo:[1.511,3.842],contorno:[[0.16,2.714],[2.725,2.714],[2.725,6.513],[0.319,6.513],[0.319,5.417],[0.16,5.417]]},
    {id:'banheiro-2',nome:'Banheiro da suíte 2',piso:'ceramica',curto:'Banheiro',rotulo:[1.032,1.873],contorno:[[0.319,0.149],[1.501,0.149],[1.501,2.618],[0.16,2.618],[0.16,1.054],[0.319,1.054]]},
    {id:'varanda',nome:'Varanda',piso:'ceramica',externo:true,rotulo:[4.119,7.12],contorno:[[0.16,6.662],[8.12,6.662],[8.12,7.588],[0.16,7.588]]}
  ],
  moveis: [
    {tipo:'bancada-cozinha',em:[2.863,0.463],tam:[1.32,0.61]},
    {tipo:'bancada',em:[1.905,1.032],tam:[1.75,0.57],gira:270},
    {tipo:'maquina-lavar',em:[1.948,2.272],tam:[0.65,0.66],gira:270},
    {tipo:'geladeira',em:[3.901,0.49],tam:[0.71,0.66]},
    {tipo:'mesa-redonda',em:[4.028,2.166],tam:[1.37,1.37],lugares:4},
    {tipo:'tapete',em:[4.034,4.944],tam:[1.87,2.03]},
    {tipo:'mesa-centro',em:[3.799,4.917],tam:[0.43,1.04]},
    {tipo:'sofa',em:[4.917,5.007],tam:[2.05,0.89],gira:90},
    {tipo:'mesa-centro',em:[4.896,6.274],tam:[0.4,0.42]},
    {tipo:'painel-tv',em:[2.842,4.949],tam:[1.26,0.05],gira:270},
    {tipo:'pia',em:[5.896,0.309],tam:[0.79,0.3]},
    {tipo:'vaso',em:[6.689,0.537],tam:[0.48,0.76]},
    {tipo:'box',em:[7.615,0.862],tam:[0.99,1.02]},
    {tipo:'guarda-roupa',em:[7.04,1.751],tam:[1.01,0.54]},
    {tipo:'guarda-roupa',em:[7.838,2.4],tam:[1.84,0.54],gira:90},
    {tipo:'criado',em:[7.881,3.656],tam:[0.63,0.46],gira:90},
    {tipo:'tapete',em:[6.364,5.002],tam:[1.36,2.68]},
    {tipo:'cama-casal',em:[7.168,4.667],tam:[1.37,1.88],gira:90},
    {tipo:'criado',em:[7.673,5.976],tam:[1.05,0.45],gira:90},
    {tipo:'painel-tv',em:[5.502,4.959],tam:[1.26,0.05],gira:270},
    {tipo:'box',em:[0.91,0.601],tam:[1.16,0.88]},
    {tipo:'vaso',em:[0.537,1.405],tam:[0.47,0.73],gira:270},
    {tipo:'pia',em:[0.319,2.203],tam:[0.81,0.3],gira:270},
    {tipo:'guarda-roupa',em:[0.436,3.485],tam:[1.52,0.53],gira:270},
    {tipo:'guarda-roupa',em:[2.113,2.991],tam:[1.2,0.53]},
    {tipo:'escrivaninha',em:[0.442,4.837],tam:[1.14,0.54],gira:270},
    {tipo:'cadeira',em:[0.968,4.816],tam:[0.69,0.49],gira:90},
    {tipo:'rack-tv',em:[0.521,5.965],tam:[1.07,0.38],gira:270},
    {tipo:'sofa',em:[2.283,5.438],tam:[1.89,0.86],gira:90},
    {tipo:'mesa-centro',em:[2.49,4.406],tam:[0.36,0.36]}
  ]
};
