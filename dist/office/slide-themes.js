// The presentation and its PPTX worker share a small set of safe, fixed colors.
// Only the theme key is persisted. No CSS or drawing markup is read from files.
export const slideThemes=Object.freeze({
  sunrise:{ink:'182941',paper:'FFFFFF',accent:'E3642B',rings:['FFF2DF','FFCB8A','FF9562']},
  lagoon:{ink:'13434A',paper:'F0FBFA',accent:'07847D',rings:['D6F3EB','86DECE','25A8A1']},
  orbit:{ink:'F4F7FF',paper:'162344',accent:'8BBFFF',rings:['223967','3255A4','699AFF']},
  paper:{ink:'202634',paper:'FFFFFF',accent:'202634',rings:[]}
});
export const knownTheme=key=>typeof key==='string'&&Object.hasOwn(slideThemes,key);
