/* Redesenho próprio a partir da planta publicada (link em "fonte"), em 25/12/2026. Metros. Formato em ../LEIA-ME.md.
   "medidas" e "area" só trazem o que está escrito na fonte. */
(window.PLANTAS = window.PLANTAS || {})['beach-class-macedo'] = {
  id: "beach-class-macedo",
  nome: "Beach Class Macêdo, studio",
  tipologia: "Studio",
  fonte: {nome:'Moura Dubeux, Beach Class Macêdo, unidade studio',url:'https://www.mouradubeux.com.br/ceara/fortaleza/aldeota/beach-class-macedo',imagem:'https://moura-dubeux-cdn-prod.loomi.com.br/media/files/planta/26_08_25/MOUMC_FP_07_Unidade_Studio_HIGH_COTAS_1.webp',consultado_em:'2026-12-25'},
  area_privativa: null,
  norte: 162,
  norte_deduzido: true,
  norte_origem: "deduzida pela rua. A construtora publica o térreo com a Rua Osvaldo Cruz à direita, e no mapa ela fica a oeste do prédio. O studio da planta é o que fica na parte de cima do andar, com a varanda para o sul. Os studios do outro lado são espelhados. Pode variar alguns graus.",
  pe_direito: null,
  observacao: "A área total não está escrita na planta. O lado para onde as portas abrem segue a folha desenhada na planta. A planta não desenha as maçanetas, então o lado da dobradiça é suposição.",
  paredes: [
    {de:[0.086,0],ate:[0.086,6.487],esp:0.172},
    {de:[4.389,0],ate:[4.389,6.487],esp:0.172},
    {de:[0,6.403],ate:[4.475,6.403],esp:0.167},
    {de:[0.172,0.994],ate:[4.303,0.994],esp:0.182},
    {de:[2.723,4.053],ate:[2.723,6.32],esp:0.108},
    {de:[2.669,4.107],ate:[4.303,4.107],esp:0.108},
    {de:[0.182,0.11],ate:[4.122,0.11],esp:0.221,tipo:'guarda-corpo'}
  ],
  pilares: [
    [0.172,0,0.182,0.221],
    [0.172,0.221,0.432,0.932],
    [4.122,0,4.303,0.932],
    [4.048,5.402,4.303,6.32],
    [2.777,6.153,4.048,6.32]
  ],
  portas: [
    {em:[1.111,6.403],largura:0.839,abre:[0.692,5.564]},
    {em:[3.202,4.107],largura:0.643,abre:[3.523,4.75]}
  ],
  janelas: [
    {em:[2.233,0.994],largura:3.032,tipo:'porta-vidro'}
  ],
  comodos: [
    {id:'varanda',nome:'Varanda',piso:'ceramica',externo:true,medidas:[3.69,0.7],contorno:[[0.432,0.221],[4.122,0.221],[4.122,0.903],[0.432,0.903]]},
    {id:'studio',nome:'Quarto, sala e cozinha',piso:'ceramica',curto:'Studio',medidas:[4.14,5.23],nota:'Medidas escritas na planta. Na entrada, a largura é 2,50 m.',rotulo:[1.693,3.759],contorno:[[0.172,1.084],[4.303,1.084],[4.303,4.053],[2.669,4.053],[2.669,6.32],[0.172,6.32]]},
    {id:'banheiro',nome:'Banheiro',piso:'ceramica',medidas:[1.25,2.15],nota:'O desenho e a cota da construtora divergem: ela escreve 2,15 m de comprimento, e o desenho dela mede cerca de 2,00 m. A largura de 1,25 m vai até a bancada.',rotulo:[3.41,5.083],contorno:[[2.777,4.161],[4.303,4.161],[4.303,5.402],[4.048,5.402],[4.048,6.153],[2.777,6.153]]}
  ],
  moveis: [
    {tipo:'planta',em:[0.81,0.562],tam:[0.59,0.53]},
    {tipo:'condensadora',em:[3.445,0.508],tam:[0.51,0.45]},
    {tipo:'rack-tv',em:[0.393,2.304],tam:[2.43,0.43],gira:270},
    {tipo:'tapete',em:[2.252,2.417],tam:[2.75,2.31]},
    {tipo:'sofa',em:[1.977,2.448],tam:[1.54,0.69],gira:270},
    {tipo:'cama-casal',em:[3.31,2.451],tam:[1.44,1.98],gira:90},
    {tipo:'mesa-centro',em:[4.004,1.394],tam:[0.48,0.47]},
    {tipo:'guarda-roupa',em:[4.021,3.629],tam:[0.84,0.55],gira:90},
    {tipo:'aparador',em:[0.393,4.357],tam:[1.67,0.43],gira:270},
    {tipo:'mesa-redonda',em:[0.763,4.325],tam:[0.79,0.79],lugares:2},
    {tipo:'armario',em:[0.393,5.756],tam:[1.12,0.43],gira:270},
    {tipo:'bancada-cozinha',em:[2.365,4.821],tam:[1.53,0.6],gira:90},
    {tipo:'geladeira',em:[2.309,5.954],tam:[0.66,0.71],gira:90},
    {tipo:'pia',em:[4.08,4.779],tam:[1.23,0.44],gira:90},
    {tipo:'vaso',em:[3.091,5.054],tam:[0.35,0.62],gira:270},
    {tipo:'box',em:[3.413,5.788],tam:[1.26,0.72],gira:180}
  ]
};
