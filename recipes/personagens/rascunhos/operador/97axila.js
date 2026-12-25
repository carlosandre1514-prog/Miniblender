add('A', blusaS.clip((v) => Math.min(v.x + 0.36, -0.08 - v.x, v.y - 1.15))); add('B', blusaL.clip((v) => Math.min(v.x + 0.36, -0.08 - v.x, v.y - 1.15)).move(0.35, 0, 0)); add('C', mangaV.clip((v) => Math.min(v.x + 0.36, -0.08 - v.x, v.y - 1.15)).move(0.7, 0, 0));
camera({ az: 0, el: 2, fov: 24 }); scene({ light: 'grafite', exposure: 2.2 });
