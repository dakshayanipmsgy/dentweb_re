const assert=require('node:assert/strict'), {calculate}=require('../solar-solutions/model.js');
const x={bill:25000,tariff:8,fixed:0,units:0,yieldDay:4.5,roof:0,daytime:75,exportRate:0,load:10,hours:4,dgDays:26,liters:4,diesel:95,replace:80,solarCost:32000,batteryCost:15000,areaPerKw:90,dod:80,eff:90,autonomy:1,om:1,loan:70,interest:10,years:5};
let a=calculate(x,'ongrid'), b=calculate(x,'hybrid'), c=calculate(x,'offgrid');
assert.equal(a.gridKwh,3125);assert.equal(a.battery,0);assert.equal(a.avoidedFuel,0);assert.equal(a.credit,0);assert.equal(b.dgBill,39520);assert.equal(b.avoidedFuel,31616);assert.ok(Math.abs(b.battery-44.44444444444)<.01);assert.ok(c.unmet>=0);assert.ok(c.exported===0);
assert.ok(calculate({...x,roof:90},'offgrid').unmet>0);
assert.equal(calculate({...x,roof:90},'ongrid').kw,1);
assert.equal(calculate({...x,units:500},'ongrid').gridKwh,500);
let z=calculate({...x,bill:0,load:0,liters:0},'hybrid');assert.equal(z.gross,0);assert.equal(z.payback,null);
let no=calculate({...x,loan:0},'ongrid');assert.equal(no.emi,0);
let free=calculate({...x,interest:0,loan:100,years:5},'ongrid');assert.equal(free.emi,free.gross/60);
for(const mode of ['ongrid','hybrid','offgrid'])for(let i=0;i<1000;i++){let r=calculate({...x,roof:i%2?i*7:0,daytime:i%101,replace:i%101,exportRate:i%9,load:i%20},mode);assert.ok(Number.isFinite(r.annualNet));assert.ok(r.direct+r.solarBackup/.9+r.solarNight/.9+r.exported<=r.generation+.00001);assert.ok(r.avoidedFuel<=r.dgBill+.001);assert.ok(r.unmet>=0)}
console.log('Passed 3,000 energy-balance cases and targeted financial assertions.',{a:a.annualNet,b:b.annualNet,c:c.annualNet});


const custom=calculate({...x,dgExpense:30000},'hybrid');assert.equal(custom.dgBill,30000);assert.equal(custom.avoidedFuel,24000);assert.equal(calculate({...x,dgExpense:30000},'ongrid').avoidedFuel,0);assert.equal(calculate({...x,dgExpense:30000,load:0},'hybrid').avoidedFuel,0);
console.log("Passed direct monthly diesel expense checks.");
