import {motionLayer} from './laboratory-frame.js?v=133';

export function standingBackdrop(T,column,screen,apparatus){
  const layer=motionLayer(T),objects=[column,screen];
  return {
    ...layer,
    draw(renderer,scene,camera,fitted,drag,version){
      const probe=drag==='sw-probe'||drag==='sw-ruler'||drag==='sw-plot';
      const reusable=fitted && apparatus.getMotion().running && (!drag||probe);
      layer.draw(renderer,scene,camera,reusable?objects:null,version);
    }
  };
}
