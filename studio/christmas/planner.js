'use strict';
const dinner = (() => {
  // Name, editable block of time in minutes, and purchases for 13 guests.
  const courses = [
    ['Main', [
      ['Glazed ham', 95, ['Ham', 1, 'serving', 13], ['Apricot preserves', 2, 'jar', 1]],
      ['Roast beef', 75, ['Beef roast', 1, 'serving', 13], ['Horseradish', 2, 'jar', 1]],
      ['Roast turkey', 150, ['Turkey', 1, 'serving', 13], ['Cranberry sauce', 2, 'jar', 2], ['Gravy', 2, 'jar', 2]],
    ]],
    ['Potatoes', [
      ['Buttery mashed potatoes', 25, ['Potatoes', 0, 'lb', 5], ['Butter', 1, 'stick', 1]],
      ['Rosemary potatoes', 60, ['Potatoes', 0, 'lb', 5], ['Rosemary', 0, 'bunch', 1]],
    ]],
    ['Vegetables', [
      ['Green beans & lemon', 25, ['Green beans', 0, 'lb', 3], ['Lemons', 0, '', 2]],
      ['Honeyed carrots', 35, ['Carrots', 0, 'lb', 3], ['Honey', 2, 'bottle', 1]],
    ]],
    ['Bread', [
      ['Dinner rolls & butter', 10, ['Dinner rolls', 2, '', 18], ['Butter', 1, 'stick', 1]],
      ['Sourdough', 5, ['Sourdough', 2, 'loaf', 2]],
    ]],
    ['Dessert', [
      ['Apple pie & cream', 5, ['Apple pie', 2, '', 2], ['Whipped cream', 1, 'can', 1]],
      ['Christmas cookies', 5, ['Cookies', 2, '', 26]],
    ]],
  ];
  const home = 15 * 60 + 15;
  function initial(hash='') {
    return {
      guests:13, table:1020, visit:hash.includes('visit') ? 'yes' : 'off',
      sequence:hash.includes('visit'), serve:15,
      choices:[+hash.includes('beef'),0,...(hash.includes('visit')?[2,2,2]:[0,0,0])], minutes:{}, checked:{}, quantities:{}
    };
  }
  function menu(s) {
    return courses.flatMap(([course,options],i) => {
      const choice=options[s.choices[i]];
      if (!choice) return [];
      const [name,minutes,...items]=choice;
      const duration=s.minutes[name] ?? minutes;
      return [{course,name,duration,start:s.table-duration,items}];
    });
  }
  function groceries(s) {
    const tally=new Map();
    for(const dish of menu(s)) for(const [name,group,unit,qty] of dish.items) {
      const item=tally.get(name) ?? {name,group,unit,qty:0};
      item.qty+=qty;
      tally.set(name,item);
    }
    return Array.from(tally.values(), item => {
      const {name,qty}=item;
      const count=Math.ceil(qty*s.guests/13);
      const key=name+'|'+qty+'|'+s.guests;
      const amount=s.quantities[key] ?? count;
      return {...item,key,amount,check:key+'|'+amount};
    });
  }
  function timeline(s) {
    const dishes=menu(s);
    let total=0;
    for(const dish of [...dishes].reverse()) {
      total=s.sequence?total+dish.duration:Math.max(total,dish.duration);
      dish.start=s.table-s.serve-(s.sequence?total:dish.duration);
    }
    dishes.sort((a,b)=>a.start-b.start);
    const earliest=home+s.serve+total;
    return {dishes,earliest,late:Math.max(earliest-s.table,0)};
  }
  function pantry(s) {
    return 'pantry:'+groceries(s).map(item=>item.check).join('/');
  }
  function clock(t) {
    if(t<0) return 'Earlier day';
    return (Math.floor(t/60)%12||12)+':'+String(t%60).padStart(2,'0')+(t<720?' am':' pm');
  }
  function quantity({unit,amount}) {
    if(!unit || amount===1 || unit==='lb') return unit;
    return ({bunch:'bunches',loaf:'loaves'})[unit] ?? unit+'s';
  }
  return {courses,initial,home,menu,groceries,pantry,timeline,clock,quantity};
})();
if(typeof module !== 'undefined') module.exports=dinner;
