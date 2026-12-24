/* Indicative monthly energy balance; no tariff or subsidy eligibility assumptions. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SolarPlanner=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
function calculate(x,mode){
 const bill=clamp(x.bill,0,1e9), tariff=clamp(x.tariff,.1,100), fixed=clamp(x.fixed,0,bill), gridKwh=x.units>0?clamp(x.units,0,1e8):(bill-fixed)/tariff;
 const yieldDay=clamp(x.yieldDay,1,8), days=365/12, exportRate=clamp(x.exportRate,0,tariff), daytime=clamp(x.daytime,0,100)/100, solarCost=clamp(x.solarCost,0,1e7), batteryCost=clamp(x.batteryCost,0,1e7), roof=clamp(x.roof,0,1e8), areaPerKw=clamp(x.areaPerKw,40,200);
 const load=clamp(x.load,0,10000), hrs=clamp(x.hours,0,24), dgDays=clamp(x.dgDays,0,days), liters=clamp(x.liters,0,1000), diesel=clamp(x.diesel,0,300), fraction=clamp(x.replace,0,100)/100, dod=clamp(x.dod,10,100)/100, eff=clamp(x.eff,50,100)/100, autonomy=clamp(x.autonomy,1,5);
 const backupDaily=load*hrs, dgKwh=backupDaily*dgDays, dgBill=x.dgExpense>0?clamp(x.dgExpense,0,1e9):liters*diesel*hrs*dgDays, effectiveDG=dgKwh>0?dgBill:0, backupTarget=dgKwh*fraction;
 const off=mode==='offgrid', hybrid=mode==='hybrid', storage=off||hybrid;
 const directNeed=gridKwh*daytime, nightNeed=off?gridKwh-directNeed:0;
 // Hybrid targets selected generator load; off-grid targets the whole illustrative load, including existing generator energy.
 const requestedBackup=off?dgKwh:backupTarget;
 const energyTarget=off?directNeed+(nightNeed+requestedBackup)/eff:hybrid?(exportRate>0?gridKwh:directNeed)+backupTarget/eff:(exportRate>0?gridKwh:directNeed);
 const targetKw=energyTarget/(yieldDay*days);
 const kw=Math.max(0,Math.min(roof>0?roof/areaPerKw:Infinity,Math.ceil(targetKw*10)/10));
 const generation=kw*yieldDay*days;
 const direct=Math.min(generation,directNeed);
 let surplus=Math.max(0,generation-direct), solarBackup=storage?Math.min(requestedBackup,surplus*eff):0;
 surplus-=solarBackup/eff;
 const solarNight=off?Math.min(nightNeed,Math.max(0,surplus)*eff):0;surplus-=solarNight/eff;
 const exported=off?0:Math.max(0,surplus); // credit only when enabled, no assumed net metering
 const credit=exported*exportRate;
 const gridCharge=hybrid?Math.max(0,requestedBackup-solarBackup)/eff:0;
 const dgDisplaced=hybrid?requestedBackup:off?solarBackup:0;
 const avoidedFuel=dgKwh>0?effectiveDG*dgDisplaced/dgKwh:0;
 const battery=storage?(off?((nightNeed/days)+backupDaily)*autonomy:backupDaily*fraction*autonomy)/(dod*eff):0;
 const gross=kw*solarCost+battery*batteryCost;
 const annualOM=gross*clamp(x.om,0,10)/100;
 const gridSaved=(direct+solarNight)*tariff+credit;
 const annualNet=12*(gridSaved+avoidedFuel-gridCharge*tariff)-annualOM;
 const loan=gross*clamp(x.loan,0,100)/100, months=clamp(x.years,1,20)*12, monthlyRate=clamp(x.interest,0,40)/1200;
 const emi=loan?(monthlyRate?loan*monthlyRate/(1-Math.pow(1+monthlyRate,-months)):loan/months):0;
 const unmet=off?Math.max(0,gridKwh+dgKwh-direct-solarNight-solarBackup):0;
 return {mode,kw,targetKw,generation,direct,exported,credit,solarBackup,solarNight,gridCharge,dgDisplaced,dgBill:effectiveDG,avoidedFuel,battery,gross,annualOM,annualNet,emi,payback:annualNet>0?gross/annualNet:null,roi:gross>0?100*annualNet/gross:null,unmet,gridKwh,roofNeeded:kw*areaPerKw,monthlyNet:annualNet/12,afterEMI:annualNet/12-emi,roofLimited:kw+0.01<targetKw,peak:storage?load:0};
}
return{calculate};});
