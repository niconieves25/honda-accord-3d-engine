// The scanned plates are not redistributed here. Links open the public catalogue
// page each plate came from; the JSON rows beside this project record the same URL.
const BODY_SECTION=new Set(['air_cleaner','control_box','control_unit','exhaust_system','wire_harness']);
export const oemSourceUrl=(diagram,market='KA')=>`https://www.hondapartsnow.com/parts-list/1993-honda-accord--4dr_ex-${market.toLowerCase()}_5mt/${BODY_SECTION.has(diagram)?'electrical_exhaust_heater_fuel':'engine'}/${diagram}.html`;
