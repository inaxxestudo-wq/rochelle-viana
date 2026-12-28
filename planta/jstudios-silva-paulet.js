/* Redesenho próprio a partir da planta publicada (link em "fonte"), em 25/12/2026. Metros. Formato em ../LEIA-ME.md.
   "medidas" e "area" só trazem o que está escrito na fonte. */
(window.PLANTAS = window.PLANTAS || {})['jstudios-silva-paulet'] = {
  id: "jstudios-silva-paulet",
  nome: "J.Studios, studio de 23,86 m²",
  tipologia: "Studio, colunas 02 a 07",
  fonte: {nome:'J. Simões, J.Studios Silva Paulet, colunas 02 a 07',url:'https://jsimoes.com.br/imovel/jstudios-silva-paulet',imagem:'https://jsimoes.com.br/thumb/0/0/CaVUlYSdh2At4216.png',consultado_em:'2026-12-25'},
  sem_medidas: "total",
  area_privativa: 23.86,
  norte: 252,
  norte_origem: "tirada da rosa dos ventos desenhada na própria planta e acertada pela direção das ruas no mapa. Vale para a coluna 5, desenhada aqui, com a janela para o sul; as colunas 2, 4 e 6 ficam para o norte. Pode variar alguns graus.",
  pe_direito: null,
  observacao: "As portas estão fechadas no desenho; para que lado elas abrem é suposição.",
  paredes: [
    {de:[0,0.077],ate:[6.997,0.077],esp:0.153},
    {de:[0.062,0],ate:[0.062,3.317],esp:0.124},
    {de:[0,3.233],ate:[6.997,3.233],esp:0.168},
    {de:[7.096,0],ate:[7.096,3.317],esp:0.197},
    {de:[0.124,1.571],ate:[2.464,1.571],esp:0.095},
    {de:[2.416,0.153],ate:[2.416,1.618],esp:0.095}
  ],
  pilares: [
    [0.124,0.153,1.006,0.335],
    [0.124,2.566,0.292,3.149]
  ],
  portas: [
    {em:[1.447,1.571],largura:0.678,abre:[1.786,0.893]},
    {em:[0.062,2.117],largura:0.853,abre:[0.915,1.691]}
  ],
  janelas: [
    {em:[7.096,1.651],largura:2.996}
  ],
  comodos: [
    {id:'quarto',nome:'Quarto e estar',piso:'ceramica',nota:'O studio é um ambiente só; a divisão entre quarto e cozinha é nossa.',rotulo:[4.359,2.515],contorno:[[2.974,0.153],[6.997,0.153],[6.997,3.149],[2.974,3.149]]},
    {id:'cozinha',nome:'Entrada e cozinha',piso:'ceramica',curto:'Cozinha',rotulo:[1.297,2.114],contorno:[[2.464,0.153],[2.974,0.153],[2.974,3.149],[0.292,3.149],[0.292,2.566],[0.124,2.566],[0.124,1.618],[2.464,1.618]]},
    {id:'banheiro',nome:'Banheiro',piso:'ceramica',rotulo:[1.261,1.166],contorno:[[1.006,0.153],[2.369,0.153],[2.369,1.523],[0.124,1.523],[0.124,0.335],[1.006,0.335]]}
  ],
  moveis: [
    {tipo:'box',em:[0.561,0.929],tam:[0.86,1.17]},
    {tipo:'vaso',em:[1.305,0.521],tam:[0.44,0.71]},
    {tipo:'pia',em:[2.154,0.838],tam:[1.36,0.42],gira:90},
    {tipo:'guarda-roupa',em:[2.73,0.878],tam:[1.44,0.52],gira:270},
    {tipo:'mesa-centro',em:[3.327,0.47],tam:[0.58,0.58]},
    {tipo:'tapete',em:[4.457,1.585],tam:[2.16,1.71]},
    {tipo:'cama-casal',em:[4.373,1.068],tam:[1.63,1.81]},
    {tipo:'escrivaninha',em:[6.064,0.419],tam:[1.79,0.52]},
    {tipo:'cadeira',em:[5.944,0.875],tam:[0.65,0.54],gira:180},
    {tipo:'sofa',em:[6.611,1.953],tam:[1.3,0.6],gira:90},
    {tipo:'sofa',em:[5.948,2.854],tam:[1.92,0.58],gira:180},
    {tipo:'mesa-redonda',em:[6.024,2.278],tam:[0.95,0.97],lugares:2},
    {tipo:'rack-tv',em:[3.954,2.901],tam:[1.89,0.48],gira:180},
    {tipo:'painel-tv',em:[3.987,3.129],tam:[1.15,0.03],gira:180},
    {tipo:'geladeira',em:[2.609,2.81],tam:[0.66,0.66],gira:180},
    {tipo:'bancada-cozinha',em:[1.268,2.883],tam:[1.94,0.52],gira:180}
  ]
};
