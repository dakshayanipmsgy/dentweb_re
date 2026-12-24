/* Indicative energy and nominal cash-flow model; not an engineering design or quotation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SolarPlanner=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
const get=(x,key,def,min,max)=>clamp(x[key]===undefined||x[key]===''?def:x[key],min,max);
const DAYS=365/12, RATES={ongrid:35,hybrid:55,offgrid:50};
// Approximate litres/hr per rated kVA, interpolated between representative loading points.
// Mahindra Powerol 50/62.5 kVA 50Hz spec sheets and Doosan G60 / Kirloskar benchmarks.
// Never assume a universal fuel curve: measured litres/hr takes precedence.
const FUEL_POINTS=[[0,.045],[25,.08],[50,.13],[75,.185],[100,.245]];
function fuelRate(kva,loadPct){
 const k=clamp(kva,0,3000),pct=clamp(loadPct,0,100);
 for(let i=1;i<FUEL_POINTS.length;i++)if(pct<=FUEL_POINTS[i][0]){const [a,b]=FUEL_POINTS[i-1],[c,d]=FUEL_POINTS[i];return k*(b+(d-b)*(pct-a)/(c-a));}
 return k*.245;
}
function assumptions(x,mode){
 const storage=mode!=='ongrid', off=mode==='offgrid';
 const bill=get(x,'bill',25000,0,1e9), tariff=get(x,'tariff',8,.1,100), fixed=clamp(x.fixed,0,bill), gridKwh=x.units>0?clamp(x.units,0,1e8):(bill-fixed)/tariff;
 const yieldDay=get(x,'yieldDay',4.5,1,8), daytime=get(x,'daytime',75,0,100)/100, exportRate=clamp(x.exportRate,0,tariff), roof=clamp(x.roof,0,1e8), areaPerKw=get(x,'areaPerKw',90,40,200);
 const rate=get(x,mode+'Rate',RATES[mode],0,1000), batteryCost=get(x,'batteryCost',15000,0,1e6), allowance=get(x,'includedStorage',1,0,20);
 const kva=clamp(x.dgKva,0,3000), pf=get(x,'powerFactor',.8,.1,1), loadPct=get(x,'dgLoadPct',75,0,100);
 const load=kva>0?kva*pf*loadPct/100:clamp(x.load,0,10000), hrs=clamp(x.hours,0,24), dgDays=clamp(x.dgDays,0,DAYS), diesel=get(x,'diesel',95,0,300);
 const autoLiters=fuelRate(kva,loadPct), liters=x.liters>0?clamp(x.liters,0,10000):autoLiters;
 const dgKwh=load*hrs*dgDays, dgBill=x.dgExpense>0?clamp(x.dgExpense,0,1e9):liters*diesel*hrs*dgDays;
 const fraction=get(x,'replace',80,0,100)/100, dod=get(x,'dod',80,10,100)/100, eff=get(x,'eff',90,50,100)/100, autonomy=get(x,'autonomy',1,1,5);
 const desired=get(x,'offset',100,0,100)/100, baseGrid=fixed+gridKwh*tariff;
 // Target percentage refers to total electricity bill; fixed charges cannot be offset.
 const wantedGrid=Math.min(gridKwh,baseGrid*desired/tariff), dayNeed=gridKwh*daytime, nightNeed=gridKwh-dayNeed;
 const targetDay=Math.min(dayNeed,wantedGrid), targetNight=off?Math.min(nightNeed,Math.max(0,wantedGrid-targetDay)):0;
 const requestedBackup=storage?dgKwh*(off?1:fraction):0;
 const targetEnergy=targetDay+targetNight/eff+requestedBackup/eff+(!off&&exportRate>0?Math.max(0,wantedGrid-targetDay):0);
 const targetKw=targetEnergy/(yieldDay*DAYS);
 const manual=x.sizeMode==='manual', requestedKw=manual?clamp(x.manualKw,0,100000):Math.ceil(targetKw*10)/10;
 const kw=Math.max(0,Math.min(roof>0?roof/areaPerKw:Infinity,requestedKw));
 // Storage must be sized for both backup and night load when off-grid.
 const dailyBackup=(off?load*hrs:load*hrs*fraction);
 const suggestedBattery=storage?(dailyBackup+targetNight/DAYS)*autonomy/(dod*eff):0;
 const battery=storage?(x.batteryMode==='manual'?clamp(x.manualBattery,0,100000):suggestedBattery):0;
 // Reference package allowance is illustrative, not a claim about an offered system.
 const included=storage?Math.min(battery,kw*allowance):0, extraBattery=Math.max(0,battery-included);
 const gross=kw*1000*rate+extraBattery*batteryCost;
 return{mode,storage,off,bill,tariff,fixed,gridKwh,yieldDay,daytime,exportRate,roof,areaPerKw,rate,batteryCost,allowance,kva,pf,loadPct,load,hrs,dgDays,diesel,autoLiters,liters,dgKwh,dgBill,fraction,dod,eff,autonomy,desired,baseGrid,wantedGrid,dayNeed,nightNeed,requestedBackup,targetKw,requestedKw,kw,suggestedBattery,battery,included,extraBattery,gross};
}
function balance(a,genFactor=1){
 const generation=a.kw*a.yieldDay*DAYS*genFactor, direct=Math.min(generation,a.dayNeed);
 let surplus=Math.max(0,generation-direct);
 // Limit recurring battery throughput to usable energy over days actually operated.
 const dailyUsable=a.battery*a.dod*a.eff;
 const backupCapacity=dailyUsable*a.dgDays;
 const possibleBackup=Math.min(a.requestedBackup,backupCapacity);
 const solarBackup=a.storage?Math.min(possibleBackup,surplus*a.eff):0;
 surplus=Math.max(0,surplus-solarBackup/a.eff);
 const solarNight=a.off?Math.min(a.nightNeed,Math.max(0,dailyUsable*DAYS-solarBackup),surplus*a.eff):0;
 surplus=Math.max(0,surplus-solarNight/a.eff);
 const gridCharge=a.mode==='hybrid'?Math.max(0,possibleBackup-solarBackup)/a.eff:0;
 const dgDisplaced=a.mode==='hybrid'?possibleBackup:a.off?solarBackup:0;
 const fraction=a.dgKwh>0?Math.min(1,dgDisplaced/a.dgKwh):0;
 const avoidedFuel=a.dgBill*fraction, exported=a.off?0:surplus;
 const credit=exported*a.exportRate;
 const savedGridUnits=direct+solarNight;
 const unmet=a.off?Math.max(0,a.gridKwh+a.dgKwh-savedGridUnits-dgDisplaced):0;
 const gridOffset=a.baseGrid>0?100*((savedGridUnits-gridCharge)*a.tariff+credit)/a.baseGrid:0;
 return{generation,direct,exported,credit,solarBackup,solarNight,gridCharge,dgDisplaced,avoidedFuel,savedGridUnits,unmet,gridOffset,fuelFraction:fraction,backupRuntime:a.load>0?dailyUsable/a.load:0};
}
function lifetime(x,a){
 const tariffGrowth=get(x,'tariffGrowth',0,0,20)/100,dieselGrowth=get(x,'dieselGrowth',0,0,20)/100,omGrowth=get(x,'omGrowth',0,0,20)/100, degradation=get(x,'degradation',.5,0,3)/100;
 const om=a.gross*get(x,'om',1,0,10)/100;
 const batteryYears=Math.round(get(x,'batteryYears',10,1,25)), batteryReplacement=get(x,'batteryReplacement',a.batteryCost,0,1e6), inverterYears=Math.round(get(x,'inverterYears',12,1,25)), inverterReplacement=get(x,'inverterReplacement',0,0,1e8);
 let without=0,withSolar=a.gross,payback=null,previous=a.gross,totalReplacements=0,totalOM=0;
 const annual=[{year:0,without,withSolar,net:-a.gross,grid:0,diesel:0,maintenance:0,replacement:0}];
 for(let year=1;year<=25;year++){
   const b=balance(a,Math.pow(1-degradation,year-1)), t=Math.pow(1+tariffGrowth,year-1), d=Math.pow(1+dieselGrowth,year-1), m=Math.pow(1+omGrowth,year-1);
   const gridBefore=a.baseGrid*12*t, dieselBefore=a.dgBill*12*d;
   const gridAfter=Math.max(0,(a.baseGrid-b.savedGridUnits*a.tariff+b.gridCharge*a.tariff)*12*t)-b.credit*12;
   const dieselAfter=Math.max(0,a.dgBill-b.avoidedFuel)*12*d;
   // Replacements at year boundary, excluding a replacement at the final 25-year endpoint.
   const replacement=(year<25&&year%batteryYears===0?a.battery*batteryReplacement*m:0)+(year<25&&year%inverterYears===0&&a.gross>0?inverterReplacement*m:0);
   const maintenance=om*m;totalOM+=maintenance;totalReplacements+=replacement;
   without+=gridBefore+dieselBefore;withSolar+=gridAfter+dieselAfter+maintenance+replacement;
   const deficit=withSolar-without;
   if(payback===null&&previous>0&&deficit<=0)payback=year-1+previous/(previous-deficit);
   previous=deficit;
   annual.push({year,without,withSolar,net:without-withSolar,grid:gridAfter,diesel:dieselAfter,maintenance,replacement});
 }
 return{without,withSolar,net:without-withSolar,annual,payback,totalReplacements,totalOM};
}
function calculate(x,mode){
 const a=assumptions(x,mode),b=balance(a), annualOM=a.gross*get(x,'om',1,0,10)/100;
 const annualNet=12*(b.savedGridUnits*a.tariff+b.credit+b.avoidedFuel-b.gridCharge*a.tariff)-annualOM;
 const loan=a.gross*get(x,'loan',70,0,100)/100, months=get(x,'years',5,1,20)*12, monthlyRate=get(x,'interest',10,0,40)/1200;
 const emi=loan?(monthlyRate?loan*monthlyRate/(1-Math.pow(1+monthlyRate,-months)):loan/months):0;
 const projection=lifetime(x,a);
 return{...a,...b,annualOM,annualNet,emi,payback:annualNet>0?a.gross/annualNet:null,roi:a.gross>0?100*annualNet/a.gross:null,roofNeeded:a.kw*a.areaPerKw,monthlyNet:annualNet/12,afterEMI:annualNet/12-emi,roofLimited:a.kw+.01<a.requestedKw,peak:a.storage?a.load:0,projection,remainingDiesel:Math.max(0,a.dgBill-b.avoidedFuel),monthlyLiters:a.diesel>0?a.dgBill/a.diesel:0,effectiveLiters:a.diesel>0&&a.hrs*a.dgDays>0?a.dgBill/(a.diesel*a.hrs*a.dgDays):0,hoursReplaced:a.hrs*a.dgDays*b.fuelFraction};
}
return{calculate,fuelRate,RATES};});
