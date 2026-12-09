export const weights=Object.freeze({'Homepage Visit':5,'Product Page Visit':10,'Pricing Page Visit':20,'Brochure Download':15,'Contact Form Submission':30,'Repeated Website Visits':10});
export const score=events=>Math.min(100,events.reduce((sum,e)=>sum+(Object.hasOwn(weights,e.eventType)?weights[e.eventType]:0),0));
export const band=n=>n>=70?'High':n>=40?'Medium':'Low';
