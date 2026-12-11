// Landing 2 content: applications (support solutions), locations, technical FAQ.
// Components reference item slugs in catalog.mjs; links go to the official Fixotech product pages.

export const APPS = [
  {
    slug: 'cable-tray-support-systems', name: 'Cable tray support systems', diagram: 'tray',
    title: 'Cable Tray Support Systems | Trapeze, Cantilever & Rod Supports | Fixotech',
    short: 'Trapeze hangers, cantilever arms and wall brackets that carry ladder and perforated trays safely.',
    intro: 'A cable tray is only as safe as what holds it up. Fixotech supplies the complete support: beam clamps or anchors at the structure, threaded rod drops, strut-channel trapezes, cantilever arms on walls and columns, and hold-down clamps for the tray itself, all galvanised and bolted together without welding.',
    parts: ['beam-clamp-hanger', 'threaded-rod', 'trapeze-cable-tray-support', 'uni-strut-channel', 'cantilever-arm', 'wall-bracket', 'spring-nuts-channel-nuts', 'hook-down-clamp'],
    tips: ['Choose support spacing from the tray load and span; heavier cable runs need closer supports.', 'Use cantilever arms on walls and columns, and trapezes where the tray hangs from a slab or beam.', 'For multi-tier runs, use one trapeze frame with several strut tiers instead of separate drops.', 'HDG or ZAM finishes for outdoor, coastal and chemical environments.'],
    faq: [['How far apart should cable tray supports be?', 'It depends on tray size, cable weight and the tray’s load rating. Typical spans are 1.5–3 m; share your cable schedule and we will recommend the spacing.'], ['Can one trapeze carry two tray tiers?', 'Yes. A strut-channel trapeze can carry several tiers, with each tier bolted to the drop rods or channel posts.']]
  },
  {
    slug: 'pipe-support-systems', name: 'Pipe & plumbing supports', diagram: 'pipe',
    title: 'Pipe Support Systems | Rubber-Lined Clamps, Clevis & Strut | Fixotech',
    short: 'EPDM-lined split clamps, clevis hangers, U-straps and strut frames for water, drainage and process pipes.',
    intro: 'Pipes need support that holds them firmly, lets them expand and keeps vibration and noise out of the building. Fixotech supplies EPDM-lined split clamps, clevis hangers, saddle clamps and U-straps, carried on threaded rod or strut channel frames from slabs, beams and walls.',
    parts: ['split-clamp', 'clevis-hanger', 'u-strap', 'saddle-clamp', 'threaded-rod', 'uni-strut-channel', 'base-plate-uni-strut', 'channel-beam-clamp'],
    tips: ['Use rubber-lined clamps on chilled and hot water lines to damp vibration and stop condensation staining.', 'Group parallel pipes on one strut trapeze to save drops and labour.', 'Riser clamps at each floor carry vertical stacks; horizontal runs hang on clevis or split clamps.', 'Match clamp size to the pipe outside diameter, including insulation where fitted.'],
    faq: [['Which pipe sizes do your clamps fit?', 'Split clamps 15–508 mm OD, U-straps 17–918 mm OD, sprinkler clamps ½"–10" and riser clamps ½"–24".'], ['Do you supply complete pipe racks?', 'Yes. Strut channel or square tube racks with base plates, cantilever arms and clamps can be supplied as a complete kit.']]
  },
  {
    slug: 'hvac-duct-supports', name: 'HVAC duct supports', diagram: 'duct',
    title: 'HVAC Duct Support Systems | Strut Trapeze & Threaded Rod | Fixotech',
    short: 'Rod-hung strut trapezes and brackets for rectangular and round ducts and AHU equipment.',
    intro: 'Ducts are wide and light, but they must hang level and stay put. Fixotech strut-channel trapezes on threaded rod carry rectangular ducts from slabs, beams and purlins, with cantilever arms and brackets for wall runs and heavy-duty square tube frames for AHU and equipment platforms.',
    parts: ['uni-strut-channel', 'threaded-rod', 'purlin-clamp', 'beam-clamp-hanger', 'cantilever-arm', 'l-cleat', 'square-tube', 'base-plate-square-tube'],
    tips: ['Strut trapezes let you level each duct run by adjusting the nuts on the rod.', 'Use purlin clamps in sheds and warehouses, beam clamps on steel structures and anchors on concrete.', 'Equipment platforms and AHU frames are best in square tube for rigidity.', 'Keep a consistent support spacing to avoid sagging and noise.'],
    faq: [['Can the same trapeze carry ducts and pipes?', 'Yes. Multi-service trapezes are common; we size the strut and rods for the combined load.'], ['Do you make platforms for AHUs?', 'Yes, from slotted square tube with heavy-duty base plates rated up to 30 kN per assembly.']]
  },
  {
    slug: 'fire-sprinkler-supports', name: 'Fire sprinkler supports', diagram: 'sprinkler',
    title: 'Fire Sprinkler Pipe Supports | Sprinkler & Riser Clamps | Fixotech',
    short: 'Clevis-loop sprinkler clamps, riser clamps and rod hangers for fire-fighting pipelines.',
    intro: 'Fire lines must stay in place for decades and work the one day they are needed. Fixotech sprinkler clamps hang branch and main lines from a single threaded rod, riser clamps carry wet-riser stacks at every floor, and beam clamps fix to steel without hot work.',
    parts: ['sprinkler-clamp', 'riser-clamp', 'threaded-rod', 'beam-clamp-hanger', 'purlin-clamp', 'split-clamp'],
    tips: ['Sprinkler clamps fit ½" to 10" pipe; choose the EPDM-lined version where vibration matters.', 'Riser clamps sit on the slab sleeve at every floor to carry the stack weight.', 'Beam clamp hangers avoid drilling and welding on steel structures.', 'Galvanised finish for humid plant rooms and wet systems.'],
    faq: [['What loads do sprinkler clamps carry?', 'Tested safe working loads range from 3.5 kN to 8.0 kN depending on size.'], ['Can I hang sprinkler lines from purlins?', 'Yes. Purlin clamps take a threaded rod directly from the roof purlin.']]
  },
  {
    slug: 'riser-wall-supports', name: 'Riser & wall supports', diagram: 'riser',
    title: 'Riser Shaft & Wall Support Systems | Vertical Brackets | Fixotech',
    short: 'Vertical wall brackets, riser clamps and channel frames for services running up shafts and walls.',
    intro: 'In riser shafts and along walls, services need tidy, repeatable fixings. Fixotech vertical wall brackets, channel frames with base plates and L-cleats, and riser clamps keep pipes, conduits and cable trays aligned floor after floor.',
    parts: ['vertical-wall-bracket', 'riser-clamp', 'u-bolt', 'uni-strut-channel', 'base-plate-uni-strut', 'l-cleat', 'd-bracket'],
    tips: ['Vertical wall brackets come in 300, 500 and 750 mm lengths, with custom sizes on request.', 'Use channel frames with base plates where several services share a shaft.', 'Riser clamps transfer each stack’s weight to the slab at every floor.', 'Slotted brackets give installation tolerance for alignment.'],
    faq: [['What sizes are the wall brackets?', '300, 500 and 750 mm standard, 1–2.5 mm thick, with custom lengths on request.'], ['Do you supply riser frames as kits?', 'Yes. Channel, base plates, cleats and clamps can be supplied as a complete riser kit.']]
  },
  {
    slug: 'solar-mounting-structures', name: 'Solar mounting structures', diagram: 'solar',
    title: 'Solar Mounting Structures Bangalore | Tilt, Ground & Elevated | Fixotech',
    short: 'Pre-engineered tilt-mount, ground-mount and elevated structures in HDG and Magnelis strut.',
    intro: 'Fixotech solar structures are pre-engineered in 41 mm strut sections and validated for wind loads with CFD pressure analysis, then hot-dip galvanised or Magnelis-coated for a long outdoor life. Rooftop tilt units, ground-mount arrays and custom elevated structures all bolt together on site.',
    parts: ['solar-tilt-mount', 'solar-ground-mount', 'solar-elevated', 'solar-clamps', 'uni-strut-channel', 'base-plate-uni-strut'],
    tips: ['GI for standard rooftops, HDG for coastal and industrial sites, ZAM/Magnelis for the longest life.', 'Elevated structures keep the roof usable and work around tanks and stairs.', 'Wind-load validation sizes legs, rails and bracing before fabrication.', 'Adjustable mid and end clamps suit different module frames up to 8 × 4 ft.'],
    faq: [['Are the structures wind-load validated?', 'Yes. Pressure is mapped across the array (−300 to +500 Pa) for four wind directions and members are sized to the worst case.'], ['Can you design around water tanks and stairs?', 'Yes. Custom elevated and overhang structures are designed around existing roof features.']]
  }
];

export const CITIES = [
  { slug: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', note: 'Our factory and head office are in Abbigere, so Bengaluru projects get the shortest lead times and direct site support.', hubs: ['Peenya', 'Whitefield', 'Electronic City', 'Bommasandra', 'Hoskote', 'Devanahalli', 'Nelamangala', 'Doddaballapur'], sectors: ['IT parks & data centres', 'Metro and infrastructure', 'Aerospace & electronics', 'Commercial buildings'] },
  { slug: 'chennai', name: 'Chennai', state: 'Tamil Nadu', note: 'Regular dispatch from Bengaluru to Chennai and the Sriperumbudur–Oragadam industrial belt.', hubs: ['Sriperumbudur', 'Oragadam', 'Ambattur', 'Guindy', 'OMR', 'Ennore'], sectors: ['Automotive plants', 'Electronics manufacturing', 'Ports & power', 'IT corridors'] },
  { slug: 'hyderabad', name: 'Hyderabad', state: 'Telangana', note: 'Cable trays and support systems shipped to Hyderabad’s data centre, pharma and IT projects.', hubs: ['HITEC City', 'Gachibowli', 'Genome Valley', 'Pashamylaram', 'Shamshabad'], sectors: ['Data centres', 'Pharma & life sciences', 'IT parks', 'Airport & logistics'] },
  { slug: 'kochi', name: 'Kochi', state: 'Kerala', note: 'Supported by our Kerala office in Kochi for shipyard, marine and commercial projects.', hubs: ['Kakkanad', 'Ernakulam', 'Kalamassery', 'Willingdon Island', 'Angamaly'], sectors: ['Shipyards & marine', 'Metro rail', 'Hospitals', 'Commercial buildings'] },
  { slug: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', note: 'Supply to Coimbatore’s engineering, textile and pump manufacturing industries.', hubs: ['SIDCO', 'Kurichi', 'Peelamedu', 'Saravanampatti', 'Tiruppur'], sectors: ['Engineering works', 'Textiles', 'Foundries', 'IT parks'] },
  { slug: 'pune', name: 'Pune', state: 'Maharashtra', note: 'Dispatch to Pune’s automotive and engineering clusters and commercial projects.', hubs: ['Chakan', 'Talegaon', 'Pimpri-Chinchwad', 'Hinjewadi', 'Ranjangaon'], sectors: ['Automotive', 'Engineering', 'IT parks', 'Warehousing'] },
  { slug: 'vijayawada', name: 'Vijayawada', state: 'Andhra Pradesh', note: 'Supply to Vijayawada, Amaravati and coastal Andhra infrastructure and industrial projects.', hubs: ['Amaravati', 'Gannavaram', 'Kondapalli', 'Guntur', 'Machilipatnam'], sectors: ['Government infrastructure', 'Power', 'Food processing', 'Commercial buildings'] }
];

export const TECH_FAQ = [
  ['What is a strut channel support system?', 'A modular framework of slotted steel channel (usually 41×41 mm), spring nuts and bolt-on fittings used to support cable trays, pipes, ducts and equipment. It is assembled on site without welding and can be adjusted or extended later.'],
  ['41×41 or 41×21 strut: which should I use?', '41×41 mm is the standard for most trapezes, frames and cantilevers. 41×21 mm is a lighter, lower-profile section for light loads and tight spaces. Fixotech makes both in 1.6 and 2.0 mm thickness.'],
  ['When do I need square tube instead of strut?', 'For heavy pipe racks, equipment and AHU platforms, tall riser frames and long cantilevers, where a closed box section resists twisting better than open channel. Fixotech square tube runs from 40×40 to 150×150 mm.'],
  ['How do I hang supports from a steel beam without drilling?', 'Use a beam clamp hanger for threaded rod, or a channel beam clamp to fix strut directly to the beam flange. Both grip the flange, so no drilling or welding is needed.'],
  ['What is the difference between GI, HDG and ZAM?', 'GI (pre-galvanised) has a thin mill zinc coat for indoor use. HDG (hot-dip galvanised) has a thick coat applied after fabrication for outdoor and harsh sites. ZAM (zinc-aluminium-magnesium) self-heals at cut edges and lasts 3–20 times longer than GI.'],
  ['Which threaded rod size should I use?', 'M8 and M10 are common for light trays, ducts and pipes; M12 to M20 for heavier loads. Fixotech supplies M6 to M20 in grade 4.6 and EN 8 steel.'],
  ['Why use rubber-lined pipe clamps?', 'The EPDM lining damps vibration and noise, protects the pipe surface and prevents bimetallic corrosion where steel clamps meet copper or other pipes.'],
  ['Can you supply a complete support kit for a project?', 'Yes. Send your drawings or BOQ and we will supply channels, fittings, rods, clamps and trays as one coordinated kit from our Bengaluru factory.'],
  ['What does a typical cable tray trapeze consist of?', 'Two threaded rods fixed to the slab or beam, a strut channel cross-member held with nuts and washers above and below, and the cable tray sitting on the strut. Fixotech supplies every part of it.'],
  ['How far apart should trapeze supports be?', 'Usually 1.5 to 3 metres, depending on tray size, cable weight and the tray load rating. Share your cable schedule and we will recommend the spacing.'],
  ['What are spring nuts and why are they used?', 'A spring nut drops into the strut channel slot, turns 90° to lock behind the serrated lips, and its spring holds it in place while you fit the bolt. It lets you fix anything anywhere along the channel.'],
  ['Can strut supports be used outdoors?', 'Yes, in hot-dip galvanised or ZAM finish. Bolted strut keeps its coating intact, unlike welded steel where welding burns through the zinc.'],
  ['What is a cantilever arm used for?', 'To carry cable trays, pipes or ducts out from a wall or column. It bolts to a channel or base plate and needs no welding.'],
  ['Do you supply supports for fire-fighting pipelines?', 'Yes. Sprinkler clamps for ½" to 10" lines, riser clamps for wet risers, and beam clamp hangers for fixing to steel without hot work.'],
  ['What load can a base plate carry?', 'The heavy-duty base plate for square tube is rated up to 30 kN per assembly under standard conditions; strut base plates suit lighter posts and frames.'],
  ['Can you make custom brackets and frames?', 'Yes. Custom brackets, frames, elbows and fabricated assemblies are made to your drawing at our Bengaluru factory.'],
  ['How quickly can you deliver?', 'Lead time depends on quantity and finish. Standard items are dispatched quickly from Bengaluru; the delivery date is confirmed with your quote.'],
  ['What should I send for a quote?', 'A BOQ, layout drawing or cable/pipe schedule, plus finish (GI, HDG or ZAM), site location and required date. WhatsApp or email works.'],
  ['Who makes these products?', 'Fixotech Engineering Systems Pvt. Ltd., an ISO 9001:2015 certified manufacturer in Abbigere, Bengaluru, with more than two decades of experience. The full catalogue is at fixotechcabletrays.in.'],
  ['Is this the official Fixotech website?', 'This is an information site run on behalf of Fixotech Engineering Systems Pvt. Ltd. The main company website, product catalogue and enquiries are at fixotechcabletrays.in.']
];

export const COIL_TO_SITE = [
  ['Steel in', 'IS-grade MS, GI and ZAM coils and sheets are checked on arrival.', 'coil-unloading'],
  ['Cut & shear', 'Hydraulic shears cut sheet and strip to exact blank sizes.', 'sheet-shearing'],
  ['Roll-form & punch', 'Strut channel is roll-formed and slotted on our own line.', 'roll-forming-line'],
  ['Bend', 'CNC press brakes form trays, brackets and fittings to profile.', 'cnc-press-brake'],
  ['Finish & dispatch', 'Galvanised or coated, inspected, packed and sent to site.', 'workshop-floor']
];

export const HERO_STEPS = [
  [-1, .05, '', 'Scroll to build a Fixotech installation', ''],
  [.05, .24, '01', 'Anchor and drop', 'Ceiling anchors and galvanised threaded rod set the height of every tier.', 'threaded-rod'],
  [.24, .32, '02', 'Strut trapeze', '41×41 strut channel bolts across the rods with nuts above and below.', 'uni-strut-channel'],
  [.32, .5, '03', 'Ladder cable tray', 'The ladder tray slides onto the trapeze and the power cables are laid in.', 'ladder-tray'],
  [.5, .6, '04', 'Second tier', 'A perforated tray on the lower tier keeps control and data cables apart.', 'perforated-tray'],
  [.6, .74, '05', 'Pipes below', 'Fire and chilled-water lines hang on EPDM rubber-lined clamps.', 'split-clamp'],
  [.74, .92, '06', 'Floor-standing frame', 'Slotted square tube on base plates carries services from the floor.', 'square-tube'],
  [.92, 2, '', 'One system. One manufacturer.', 'Every part above is made by Fixotech in Bengaluru.', '']
];

export const ABOUT = {
  facts: [['20+ years', 'manufacturing cable management and support systems'], ['ISO 9001:2015', 'certified quality management'], ['ITC tested', 'products tested at the Institute of Testing & Certification (India)'], ['2 offices', 'Abbigere, Bengaluru (factory) and Kochi, Kerala']],
  values: [['Wide range', 'A complete cable management and support portfolio under one roof.'], ['Hi-tech facility', 'Latest machinery, continuously upgraded.'], ['Skilled team', 'Experienced engineering professionals.'], ['Competitive pricing', 'Direct-from-manufacturer value.'], ['Full customisation', 'Built to your exact specification.'], ['On-time delivery', 'Consistent, dependable schedules.']]
};
