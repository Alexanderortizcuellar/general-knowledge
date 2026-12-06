import type { AnatomyItemData, BodySystem } from '../types/anatomy';

export const BODY_SYSTEMS: ('All' | BodySystem)[] = [
  'All',
  'Skeletal & Muscular',
  'Nervous & Sensory',
  'Cardiovascular & Respiratory',
  'Digestive, Renal & Endocrine',
  'Immune, Lymphatic & Integumentary',
];

export const ANATOMY_SYSTEM_DESCRIPTIONS: Record<
  BodySystem,
  { subtitle: string; badgeColor: string }
> = {
  'Skeletal & Muscular': {
    subtitle: '206 bones, joints, tendons, and striated/smooth muscle groups',
    badgeColor: 'teal',
  },
  'Nervous & Sensory': {
    subtitle: 'Brain regions, cranial nerves, spinal cord, eye, and inner ear',
    badgeColor: 'purple',
  },
  'Cardiovascular & Respiratory': {
    subtitle: 'Heart chambers, valves, major arteries/veins, lungs, and gas exchange',
    badgeColor: 'rose',
  },
  'Digestive, Renal & Endocrine': {
    subtitle: 'GI tract organs, liver, nephrons, pituitary, thyroid, and pancreas',
    badgeColor: 'amber',
  },
  'Immune, Lymphatic & Integumentary': {
    subtitle: 'Spleen, thymus, lymphocytes, bone marrow, and skin layers',
    badgeColor: 'emerald',
  },
};

export const ANATOMY_DATA: AnatomyItemData[] = [
  // ==========================================================================
  // 1. SKELETAL & MUSCULAR SYSTEM (10)
  // ==========================================================================
  {
    id: 'femur-bone',
    name: 'Femur (Thigh Bone)',
    altNames: ['Femur', 'Thigh Bone', 'Thighbone'],
    system: 'Skeletal & Muscular',
    location: 'Upper Leg / Thigh (Articulates with Pelvis at Acetabulum and Tibia/Patella at Knee)',
    acceptedLocations: ['Thigh', 'Upper leg', 'Lower limb', 'Pelvis and knee'],
    primaryFunction: 'Supports the entire weight of the upper body during standing, walking, and running',
    acceptedFunctions: ['Supports body weight', 'Longest and strongest bone', 'Locomotion'],
    keyMetricOrFact: 'Longest, heaviest, and strongest bone in the human body (~26% of a person’s height)',
    notableFact:
      'The femur is the single longest, heaviest, and strongest bone in the human skeleton; its rounded head fits into the acetabulum of the pelvis to form the hip ball-and-socket joint, and its shaft can withstand compressive forces exceeding 1,800–2,500 pounds.',
  },
  {
    id: 'stapes-ossicles',
    name: 'Stapes (Stirrup) & Auditory Ossicles',
    altNames: ['Stapes', 'Stirrup', 'Malleus Incus Stapes', 'Auditory Ossicles'],
    system: 'Skeletal & Muscular',
    location: 'Middle Ear Cavity (Tympanic Cavity inside the Temporal Bone)',
    acceptedLocations: ['Middle ear', 'Ear', 'Temporal bone'],
    primaryFunction: 'Transmits and amplifies acoustic vibrations from the incus to the oval window of the inner ear',
    acceptedFunctions: ['Transmits sound vibrations to inner ear', 'Amplifies sound in middle ear'],
    keyMetricOrFact: 'Smallest and lightest bone in the human body (~3 × 2.5 mm)',
    notableFact:
      'Measuring just 3 by 2.5 millimeters, the stapes ("stirrup") is the smallest bone in the human body; together with the malleus (hammer) and incus (anvil), the three auditory ossicles mechanically amplify sound vibrations from the eardrum to the fluid-filled cochlea.',
  },
  {
    id: 'atlas-axis-vertebrae',
    name: 'Atlas (C1) & Axis (C2) Cervical Vertebrae',
    altNames: ['Atlas and Axis', 'Atlas', 'Axis', 'C1 and C2 Vertebrae'],
    system: 'Skeletal & Muscular',
    location: 'Uppermost Cervical Spine (Base of the Skull / Occipital Condyles)',
    acceptedLocations: ['Cervical spine', 'Neck', 'Base of skull'],
    primaryFunction: 'Supports the globe of the skull (Atlas C1, "yes" nod) and provides the odontoid pivot for head rotation (Axis C2, "no" shake)',
    acceptedFunctions: ['Supports the skull and allows head rotation', 'Nodding and rotating the head'],
    keyMetricOrFact: 'First two of the 7 cervical vertebrae (out of 33 total vertebrae in the human spine)',
    notableFact:
      'The ring-shaped first cervical vertebra, the Atlas (C1, named after the Greek Titan holding up the heavens), has no vertebral body and cradles the occipital condyles for nodding "yes", while the second vertebra, the Axis (C2), projects a tooth-like peg (the dens) that lets the head pivot "no".',
  },
  {
    id: 'clavicle-collarbone',
    name: 'Clavicle (Collarbone)',
    altNames: ['Clavicle', 'Collarbone'],
    system: 'Skeletal & Muscular',
    location: 'Anterior Shoulder Girdle (Between the Sternum Manubrium and Scapula Acromion)',
    acceptedLocations: ['Shoulder girdle', 'Between sternum and scapula', 'Upper chest'],
    primaryFunction: 'Acts as a rigid strut holding the shoulder and arm laterally away from the thorax for free range of motion',
    acceptedFunctions: ['Connects arm to trunk', 'Strut between sternum and scapula'],
    keyMetricOrFact: 'Only long bone in the human body that lies horizontally & first bone to begin ossifying in the embryo',
    notableFact:
      'The S-shaped clavicle is the only long bone in the human body oriented horizontally, the very first bone to begin ossification in the fetus (around week 5–6), and one of the most commonly fractured bones due to falls onto the shoulder or outstretched hand.',
  },
  {
    id: 'patella-kneecap',
    name: 'Patella (Kneecap)',
    altNames: ['Patella', 'Kneecap'],
    system: 'Skeletal & Muscular',
    location: 'Anterior Knee Joint (Embedded within the Quadriceps Femoris Tendon)',
    acceptedLocations: ['Knee', 'Anterior knee joint', 'Quadriceps tendon'],
    primaryFunction: 'Increases the mechanical leverage (moment arm) of the quadriceps tendon by ~30% during knee extension',
    acceptedFunctions: ['Increases leverage of quadriceps', 'Protects the knee joint'],
    keyMetricOrFact: 'Largest sesamoid bone (a bone embedded within a tendon) in the human body',
    notableFact:
      'The patella is the largest sesamoid bone in the human skeleton; embedded within the quadriceps tendon and connected to the tibial tuberosity via the patellar ligament, it acts as a anatomical pulley that boosts the extension torque of the quadriceps.',
  },
  {
    id: 'diaphragm-muscle',
    name: 'Thoracic Diaphragm',
    altNames: ['Diaphragm', 'Thoracic Diaphragm'],
    system: 'Skeletal & Muscular',
    location: 'Floor of the Thoracic Cavity (Separating the Chest Cavity from the Abdominal Cavity)',
    acceptedLocations: ['Between thoracic and abdominal cavities', 'Base of chest', 'Below the lungs'],
    primaryFunction: 'Contracts and flattens downward to create negative intrathoracic pressure, drawing air into the lungs (inspiration)',
    acceptedFunctions: ['Primary muscle of respiration', 'Breathing and inhalation', 'Separates thorax and abdomen'],
    keyMetricOrFact: 'Primary skeletal muscle of respiration • Innervated by the Phrenic Nerve (C3–C5)',
    notableFact:
      'A dome-shaped sheet of internal skeletal muscle separating the thoracic and abdominal cavities; innervated by the phrenic nerve ("C3, 4, 5 keeps the diaphragm alive") and pierced by three major openings (hiatuses) for the inferior vena cava, esophagus, and descending aorta.',
  },
  {
    id: 'gluteus-maximus-sartorius',
    name: 'Gluteus Maximus & Sartorius Muscles',
    altNames: ['Gluteus Maximus', 'Sartorius'],
    system: 'Skeletal & Muscular',
    location: 'Posterior Hip / Pelvis (Gluteus Maximus) & Anterior Thigh (Sartorius)',
    acceptedLocations: ['Hip and thigh', 'Pelvis and femur', 'Buttocks and thigh'],
    primaryFunction: 'Gluteus maximus is the primary hip extensor for upright posture and climbing; Sartorius flexes and rotates the hip and knee',
    acceptedFunctions: ['Hip extension and upright posture', 'Largest and longest muscles'],
    keyMetricOrFact: 'Gluteus Maximus = Largest/heaviest muscle by mass • Sartorius = Longest muscle in the human body',
    notableFact:
      'The gluteus maximus is the largest and heaviest muscle in the human body by volume—uniquely enlarged in humans to keep the trunk erect during bipedal walking and running—while the ribbon-like sartorius ("tailor’s muscle") running diagonally across the thigh is the longest.',
  },
  {
    id: 'masseter-muscle',
    name: 'Masseter (Jaw Muscle)',
    altNames: ['Masseter', 'Masseter Muscle'],
    system: 'Skeletal & Muscular',
    location: 'Cheek / Jaw (Zygomatic Arch to the Ramus and Angle of the Mandible)',
    acceptedLocations: ['Jaw', 'Cheek', 'Mandible and zygomatic arch'],
    primaryFunction: 'Elevates the mandible (lower jaw) to close the mouth with high force during mastication (chewing)',
    acceptedFunctions: ['Elevates mandible for chewing', 'Mastication', 'Closes the jaw'],
    keyMetricOrFact: 'Strongest muscle in the human body based on force exerted relative to its cross-sectional weight',
    notableFact:
      'One of the four muscles of mastication (innervated by the mandibular division of the trigeminal nerve, CN V3), the masseter can generate bite forces of 70 to over 90 kg (200 lbs) on the molars.',
  },
  {
    id: 'achilles-calcaneal-tendon',
    name: 'Achilles Tendon (Calcaneal Tendon)',
    altNames: ['Achilles Tendon', 'Calcaneal Tendon'],
    system: 'Skeletal & Muscular',
    location: 'Posterior Lower Leg / Ankle (Connects Gastrocnemius & Soleus to the Calcaneus Heel Bone)',
    acceptedLocations: ['Posterior ankle', 'Heel', 'Calf to calcaneus'],
    primaryFunction: 'Plantarflexes the foot at the ankle joint, storing and releasing elastic energy during walking, running, and jumping',
    acceptedFunctions: ['Plantarflexes the foot', 'Connects calf muscles to heel bone'],
    keyMetricOrFact: 'Thickest and strongest tendon in the human body (withstands loads up to 4–12× body weight)',
    notableFact:
      'Uniting the gastrocnemius and soleus calf muscles (the triceps surae) to the calcaneus (heel bone), the Achilles tendon is the thickest and strongest tendon in the human body, acting like a giant biological spring during running.',
  },
  {
    id: 'rotator-cuff-sitS',
    name: 'Rotator Cuff (SITS Muscles)',
    altNames: ['Rotator Cuff', 'SITS Muscles', 'Supraspinatus Infraspinatus Teres Minor Subscapularis'],
    system: 'Skeletal & Muscular',
    location: 'Glenohumeral (Shoulder) Joint Capsule (Scapula to Greater/Lesser Tubercles of Humerus)',
    acceptedLocations: ['Shoulder joint', 'Scapula to humerus', 'Glenohumeral joint'],
    primaryFunction: 'Stabilizes the head of the humerus inside the shallow glenoid cavity of the scapula while abducting and rotating the arm',
    acceptedFunctions: ['Stabilizes the shoulder joint', 'Rotates and abducts humerus'],
    keyMetricOrFact: '4 Muscles (Mnemonic SITS): Supraspinatus, Infraspinatus, Teres minor, Subscapularis',
    notableFact:
      'Because the shoulder’s ball-and-socket joint trades bony depth for 360-degree mobility, the four SITS tendons fuse around the humeral head like a muscular cuff to keep the shoulder centered during overhead motion.',
  },

  // ==========================================================================
  // 2. NERVOUS & SENSORY SYSTEM (9)
  // ==========================================================================
  {
    id: 'cerebellum-brain',
    name: 'Cerebellum ("Little Brain")',
    altNames: ['Cerebellum', 'Little Brain'],
    system: 'Nervous & Sensory',
    location: 'Posterior Cranial Fossa (Hindbrain, beneath the Occipital Lobes and behind the Brainstem)',
    acceptedLocations: ['Hindbrain', 'Posterior cranial fossa', 'Back of the brain'],
    primaryFunction: 'Coordinates fine voluntary motor movements, balance, posture, equilibrium, and motor learning',
    acceptedFunctions: ['Motor coordination and balance', 'Posture and fine motor control'],
    keyMetricOrFact: 'Occupies ~10% of total brain volume but contains over 50–80% of all neurons in the human brain',
    notableFact:
      'With its tightly folded folia and branching white-matter "arbor vitae" (Tree of Life), the cerebellum packs more than half of the brain’s total neurons (~69 billion granule cells) into just 10% of its volume to continuously fine-tune motor precision and balance.',
  },
  {
    id: 'hippocampus-limbic',
    name: 'Hippocampus',
    altNames: ['Hippocampus'],
    system: 'Nervous & Sensory',
    location: 'Medial Temporal Lobe of the Cerebrum (Limbic System, one in each hemisphere)',
    acceptedLocations: ['Medial temporal lobe', 'Limbic system', 'Temporal lobe'],
    primaryFunction: 'Consolidates short-term experiences into long-term declarative/episodic memories and encodes spatial navigation maps',
    acceptedFunctions: ['Memory consolidation and spatial navigation', 'Forms long-term memories'],
    keyMetricOrFact: 'Named after the Greek word for "seahorse" due to its curved coronal cross-section',
    notableFact:
      'A seahorse-shaped structure in the medial temporal lobe essential for converting new experiences into permanent long-term memories and building mental spatial maps (via "place cells"); it is one of the first brain regions damaged in Alzheimer’s disease.',
  },
  {
    id: 'hypothalamus-homeostasis',
    name: 'Hypothalamus',
    altNames: ['Hypothalamus'],
    system: 'Nervous & Sensory',
    location: 'Ventral Diencephalon (Below the Thalamus and directly above the Pituitary Gland via the Infundibulum)',
    acceptedLocations: ['Below the thalamus', 'Diencephalon', 'Base of forebrain'],
    primaryFunction: 'Master regulator of homeostasis (body temperature, hunger, thirst, circadian rhythms) and bridge between nervous and endocrine systems',
    acceptedFunctions: ['Regulates homeostasis and pituitary gland', 'Controls body temperature hunger thirst'],
    keyMetricOrFact: 'Size of an almond (~4 grams) • Controls the Pituitary Gland & Autonomic Nervous System',
    notableFact:
      'Though weighing only ~4 grams (the size of an almond), the hypothalamus acts as the body’s thermostat and master command link between the brain and the endocrine system, commanding the pituitary gland and the Suprachiasmatic Nucleus (master 24-hour circadian clock).',
  },
  {
    id: 'medulla-oblongata-brainstem',
    name: 'Medulla Oblongata (Brainstem)',
    altNames: ['Medulla Oblongata', 'Medulla', 'Brainstem'],
    system: 'Nervous & Sensory',
    location: 'Lowest Part of the Brainstem (Continuous with the Pons above and the Spinal Cord below at the Foramen Magnum)',
    acceptedLocations: ['Lower brainstem', 'Above spinal cord', 'Base of brainstem'],
    primaryFunction: 'Autonomically regulates vital involuntary life functions: heart rate, blood pressure (vasomotor tone), and respiratory rhythm',
    acceptedFunctions: ['Controls heart rate breathing and blood pressure', 'Vital involuntary autonomic functions'],
    keyMetricOrFact: 'Site of the Pyramidal Decussation (where ~90% of motor nerve fibers cross to the opposite side of the body)',
    notableFact:
      'The lowest segment of the brainstem (below the midbrain and pons); it houses the cardiac, respiratory, and vasomotor centers essential for life, as well as the pyramidal decussation explaining why the left cerebral hemisphere controls the right side of the body.',
  },
  {
    id: 'corpus-callosum',
    name: 'Corpus Callosum',
    altNames: ['Corpus Callosum'],
    system: 'Nervous & Sensory',
    location: 'Deep Longitudinal Fissure of the Cerebrum (Bridging the Left and Right Cerebral Hemispheres)',
    acceptedLocations: ['Between left and right cerebral hemispheres', 'Deep longitudinal fissure'],
    primaryFunction: 'Integrates motor, sensory, and cognitive information between the left and right hemispheres of the brain',
    acceptedFunctions: ['Connects left and right cerebral hemispheres', 'Interhemispheric communication'],
    keyMetricOrFact: 'Largest white-matter tract in the human brain (~200–250 million myelinated axonal fibers)',
    notableFact:
      'A C-shaped bundle of over 200 million myelinated nerve fibers that forms a high-speed neural bridge between the left and right cerebral hemispheres.',
  },
  {
    id: 'vagus-nerve-cn-x',
    name: 'Vagus Nerve (Cranial Nerve X)',
    altNames: ['Vagus Nerve', 'Cranial Nerve X', 'CN X', 'Tenth Cranial Nerve'],
    system: 'Nervous & Sensory',
    location: 'Exits the Medulla via the Jugular Foramen and descends through the Neck, Thorax, and Abdomen',
    acceptedLocations: ['Brainstem to thorax and abdomen', 'Neck chest and abdomen'],
    primaryFunction: 'Primary parasympathetic nerve ("rest and digest") slowing heart rate, stimulating digestion, and carrying visceral sensory feedback',
    acceptedFunctions: ['Primary parasympathetic nerve', 'Rest and digest control of heart lungs gut'],
    keyMetricOrFact: 'Longest and most widely distributed of the 12 pairs of Cranial Nerves (~75% of all parasympathetic fibers)',
    notableFact:
      'Its Latin name means "The Wanderer": Cranial Nerve X wanders all the way from the medulla oblongata down through the neck and chest into the abdomen, supplying parasympathetic ("rest-and-digest") fibers to the heart, lungs, and digestive tract.',
  },
  {
    id: 'sciatic-nerve',
    name: 'Sciatic Nerve',
    altNames: ['Sciatic Nerve'],
    system: 'Nervous & Sensory',
    location: 'Lumbosacral Plexus (L4–S3) through the Greater Sciatic Foramen down the Posterior Thigh',
    acceptedLocations: ['Lower back to posterior leg', 'Sacral plexus to foot', 'Posterior thigh'],
    primaryFunction: 'Provides motor innervation to the hamstring muscles and (via tibial/fibular branches) all muscles and skin of the lower leg and foot',
    acceptedFunctions: ['Innervates posterior thigh and lower leg', 'Longest and thickest nerve in body'],
    keyMetricOrFact: 'Largest, thickest (~2 cm wide), and longest single nerve in the human body (Spinal roots L4–S3)',
    notableFact:
      'About as thick as a human thumb (~2 cm diameter) at its origin in the sacral plexus (L4–S3), the sciatic nerve is the largest single peripheral nerve in the body, running from the pelvis down the back of each leg.',
  },
  {
    id: 'retina-fovea-optic',
    name: 'Retina, Fovea Centralis & Photoreceptors (Rods & Cones)',
    altNames: ['Retina', 'Fovea Centralis', 'Rods and Cones', 'Photoreceptors'],
    system: 'Nervous & Sensory',
    location: 'Innermost Posterior Coat of the Eye (Projecting via the Optic Nerve, CN II)',
    acceptedLocations: ['Posterior eye', 'Back of the eyeball', 'Inner layer of the eye'],
    primaryFunction: 'Transduces incoming light photons into neural electrical signals via ~120 million Rods (dim/night vision) and ~6 million Cones (color/sharp acuity)',
    acceptedFunctions: ['Converts light into neural signals', 'Phototransduction via rods and cones'],
    keyMetricOrFact: 'Fovea Centralis = 100% Cones (sharpest visual acuity) • Optic Disc = Blind Spot (0 photoreceptors)',
    notableFact:
      'Embryologically an outgrowth of the brain itself, the retina contains ~120 million rods for low-light scotopic vision and ~6 million cones concentrated in the central fovea centralis for high-acuity color vision.',
  },
  {
    id: 'cochlea-vestibular-ear',
    name: 'Cochlea (Organ of Corti) & Semicircular Canals',
    altNames: ['Cochlea', 'Organ of Corti', 'Semicircular Canals', 'Inner Ear'],
    system: 'Nervous & Sensory',
    location: 'Bony Labyrinth of the Inner Ear (Petrous Portion of the Temporal Bone; CN VIII)',
    acceptedLocations: ['Inner ear', 'Temporal bone', 'Bony labyrinth'],
    primaryFunction: 'Cochlea transduces fluid waves into auditory nerve signals (hearing); 3 orthogonal Semicircular Canals detect rotational head acceleration (balance)',
    acceptedFunctions: ['Hearing and vestibular balance', 'Auditory transduction and equilibrium'],
    keyMetricOrFact: 'Snail-shaped spiral (2.5–2.75 turns) lined with mechanosensory Hair Cells (Vestibulocochlear Nerve, CN VIII)',
    notableFact:
      'The inner ear houses two sensory systems connected to Cranial Nerve VIII: the snail-coiled cochlea (where hair cells in the Organ of Corti detect sound frequencies along the basilar membrane) and three mutually perpendicular semicircular canals that sense 3D head rotation.',
  },

  // ==========================================================================
  // 3. CARDIOVASCULAR & RESPIRATORY SYSTEM (8)
  // ==========================================================================
  {
    id: 'left-ventricle-aorta',
    name: 'Left Ventricle & Aorta',
    altNames: ['Left Ventricle', 'Aorta', 'Ascending Aorta'],
    system: 'Cardiovascular & Respiratory',
    location: 'Posteroinferior Apex of the Heart pumping into the Aortic Arch (Mediastinum)',
    acceptedLocations: ['Heart', 'Lower left chamber of heart', 'Mediastinum'],
    primaryFunction: 'Pumps oxygenated blood through the aortic valve into the aorta to perfuse the entire systemic circulation',
    acceptedFunctions: ['Pumps oxygenated blood to the entire body', 'Systemic circulation pump'],
    keyMetricOrFact: 'Left ventricular myocardium is ~3× thicker than the right ventricle • Aorta is the largest artery (~2.5–3 cm diameter)',
    notableFact:
      'Because the left ventricle must pump oxygenated blood against high systemic vascular resistance to the entire body (whereas the right ventricle only pumps to the nearby lungs), its muscular wall is three times thicker than the right ventricle’s.',
  },
  {
    id: 'sinoatrial-node-pacemaker',
    name: 'Sinoatrial (SA) Node',
    altNames: ['Sinoatrial Node', 'SA Node', 'Sinus Node', 'Cardiac Pacemaker'],
    system: 'Cardiovascular & Respiratory',
    location: 'Upper Wall of the Right Atrium (Near the entrance of the Superior Vena Cava)',
    acceptedLocations: ['Right atrium', 'Upper wall of right atrium'],
    primaryFunction: 'Spontaneously generates electrical action potentials (60–100 bpm at rest) that initiate each heartbeat (sinus rhythm)',
    acceptedFunctions: ['Natural pacemaker of the heart', 'Initiates cardiac electrical impulse'],
    keyMetricOrFact: 'Natural pacemaker of the heart • Signal travels SA Node → AV Node → Bundle of His → Purkinje Fibers',
    notableFact:
      'Located in the upper posterior wall of the right atrium, the SA node consists of specialized autorhythmic cardiomyocytes that depolarize spontaneously, setting normal sinus rhythm before the impulse pauses briefly at the AV node.',
  },
  {
    id: 'heart-valves-mitral-tricuspid',
    name: 'Mitral (Bicuspid) & Tricuspid Atrioventricular Valves',
    altNames: ['Mitral Valve', 'Bicuspid Valve', 'Tricuspid Valve', 'Atrioventricular Valves'],
    system: 'Cardiovascular & Respiratory',
    location: 'Between Atria and Ventricles (Tricuspid on Right; Mitral/Bicuspid on Left), anchored by Chordae Tendineae',
    acceptedLocations: ['Between atria and ventricles', 'Left and right AV junctions of heart'],
    primaryFunction: 'Prevent backflow (regurgitation) of blood from the ventricles into the atria during ventricular contraction (systole)',
    acceptedFunctions: ['Prevents backflow from ventricles to atria', 'One-way blood flow in heart'],
    keyMetricOrFact: 'Closure of AV valves (Mitral & Tricuspid) produces the first heart sound ("Lub" / S1); Semilunar valves produce "Dub" / S2',
    notableFact:
      'The right atrioventricular valve has three cusps (Tricuspid), while the left atrioventricular valve has two cusps (Mitral / Bicuspid); tethered to papillary muscles by tough chordae tendineae ("heart strings"), their closure creates the "lub" (S1) heart sound.',
  },
  {
    id: 'pulmonary-artery-vein',
    name: 'Pulmonary Arteries & Pulmonary Veins',
    altNames: ['Pulmonary Artery', 'Pulmonary Veins', 'Pulmonary Circulation'],
    system: 'Cardiovascular & Respiratory',
    location: 'Right Ventricle → Pulmonary Trunk/Arteries → Lungs → 4 Pulmonary Veins → Left Atrium',
    acceptedLocations: ['Between heart and lungs', 'Right ventricle to lungs to left atrium'],
    primaryFunction: 'Carries deoxygenated blood from the right ventricle to the lungs and returns freshly oxygenated blood to the left atrium',
    acceptedFunctions: ['Carries blood between heart and lungs for gas exchange', 'Pulmonary circulation'],
    keyMetricOrFact: 'Only arteries in the adult body that carry deoxygenated blood (and only veins that carry oxygenated blood)',
    notableFact:
      'Because "arteries" are defined as vessels carrying blood away from the heart and "veins" toward the heart, the pulmonary arteries are the only arteries in the postnatal body that transport deoxygenated blood, while the four pulmonary veins are the only veins carrying oxygen-rich blood.',
  },
  {
    id: 'vena-cava-superior-inferior',
    name: 'Superior & Inferior Vena Cava',
    altNames: ['Vena Cava', 'Inferior Vena Cava', 'Superior Vena Cava', 'IVC and SVC'],
    system: 'Cardiovascular & Respiratory',
    location: 'Posterior Thoracic & Abdominal Cavities (Emptying directly into the Right Atrium of the Heart)',
    acceptedLocations: ['Empties into right atrium', 'Thorax and abdomen'],
    primaryFunction: 'Returns all systemic deoxygenated venous blood from the upper body (SVC) and lower body (IVC) back to the right atrium',
    acceptedFunctions: ['Returns deoxygenated blood from body to right atrium', 'Largest veins in the body'],
    keyMetricOrFact: 'Inferior Vena Cava (IVC) is the largest vein in the human body',
    notableFact:
      'The two great caval veins deliver all systemic venous blood back into the right atrium: the Superior Vena Cava drains the head, neck, arms, and upper chest, while the Inferior Vena Cava—the largest vein in the human body—drains everything below the diaphragm.',
  },
  {
    id: 'pulmonary-alveoli',
    name: 'Pulmonary Alveoli',
    altNames: ['Alveoli', 'Pulmonary Alveoli', 'Alveolus'],
    system: 'Cardiovascular & Respiratory',
    location: 'Terminal Ends of the Respiratory Bronchioles inside the Right (3-lobed) and Left (2-lobed) Lungs',
    acceptedLocations: ['Lungs', 'Terminal bronchioles', 'Respiratory zone of lungs'],
    primaryFunction: 'Primary site of gas exchange where O₂ diffuses into pulmonary capillaries and CO₂ diffuses out to be exhaled',
    acceptedFunctions: ['Gas exchange of oxygen and carbon dioxide in the lungs'],
    keyMetricOrFact: '~300–500 million alveoli per human • Total surface area of ~70–100 m² (size of a tennis court)',
    notableFact:
      'Human lungs contain ~300–500 million microscopic air sacs (alveoli) whose ultra-thin (0.5 µm) walls provide an internal gas-exchange surface area the size of a tennis court (~70–100 m²); Type II alveolar cells secrete surfactant to prevent them from collapsing during exhalation.',
  },
  {
    id: 'epiglottis-larynx-trachea',
    name: 'Epiglottis, Larynx & Trachea',
    altNames: ['Epiglottis', 'Larynx', 'Trachea', 'Windpipe'],
    system: 'Cardiovascular & Respiratory',
    location: 'Anterior Neck / Pharynx (Laryngopharynx leading into the C-ring Cartilaginous Trachea)',
    acceptedLocations: ['Throat and anterior neck', 'Larynx and pharynx', 'Airway'],
    primaryFunction: 'Epiglottis folds down over the glottis during swallowing to route food into the esophagus and prevent aspiration into the trachea',
    acceptedFunctions: ['Prevents food from entering the trachea during swallowing', 'Voice box and airway protection'],
    keyMetricOrFact: 'Composed of elastic cartilage • Trachea is reinforced by 16–20 C-shaped hyaline cartilage rings',
    notableFact:
      'The leaf-shaped elastic-cartilage epiglottis acts as a switchboard valve in the throat: it stays upright during breathing so air enters the larynx (voice box) and trachea, then flips down like a trapdoor during swallowing to divert food and liquid into the posterior esophagus.',
  },
  {
    id: 'erythrocytes-hemoglobin',
    name: 'Erythrocytes (Red Blood Cells) & Hemoglobin',
    altNames: ['Erythrocytes', 'Red Blood Cells', 'Hemoglobin', 'RBCs'],
    system: 'Cardiovascular & Respiratory',
    location: 'Produced in Red Bone Marrow (Erythropoiesis) and circulating throughout the Vascular System',
    acceptedLocations: ['Bloodstream and red bone marrow', 'Circulatory system'],
    primaryFunction: 'Binds up to 4 O₂ molecules per iron-containing hemoglobin protein in the lungs and delivers oxygen to systemic tissues',
    acceptedFunctions: ['Transports oxygen via iron-containing hemoglobin', 'Oxygen transport in blood'],
    keyMetricOrFact: 'Biconcave discs lacking a nucleus or mitochondria at maturity • Lifespan of ~120 days (~25 trillion in body)',
    notableFact:
      'Mature human red blood cells eject their nucleus and organelles to maximize space for ~270 million iron-bearing hemoglobin molecules per cell and assume a flexible biconcave-disc shape that squeezes through narrow capillaries for 120 days before recycling in the spleen and liver.',
  },

  // ==========================================================================
  // 4. DIGESTIVE, RENAL & ENDOCRINE SYSTEM (8)
  // ==========================================================================
  {
    id: 'liver-hepatocytes',
    name: 'Liver',
    altNames: ['Liver', 'Hepatic System'],
    system: 'Digestive, Renal & Endocrine',
    location: 'Right Upper Quadrant of the Abdominal Cavity (Immediately below the Diaphragm)',
    acceptedLocations: ['Right upper quadrant of abdomen', 'Below the diaphragm'],
    primaryFunction: 'Produces bile for lipid emulsification, detoxifies blood from the hepatic portal vein, stores glycogen, and synthesizes plasma proteins & urea',
    acceptedFunctions: ['Produces bile detoxifies blood and regulates metabolism', 'Largest internal organ'],
    keyMetricOrFact: 'Largest solid internal organ and largest gland in the human body (~1.5 kg) • Capable of full regeneration',
    notableFact:
      'Weighing ~1.5 kg, the liver is the body’s largest internal organ and chemical processing plant—performing over 500 functions including bile synthesis, glycogen storage, clotting factor production, and ammonia-to-urea conversion—and is the only visceral organ capable of regenerating lost tissue.',
  },
  {
    id: 'small-intestine-duodenum-villi',
    name: 'Small Intestine (Duodenum, Jejunum & Ileum)',
    altNames: ['Small Intestine', 'Duodenum Jejunum Ileum', 'Duodenum'],
    system: 'Digestive, Renal & Endocrine',
    location: 'Central & Lower Abdominal Cavity (From the Pyloric Sphincter of the Stomach to the Ileocecal Valve)',
    acceptedLocations: ['Abdominal cavity', 'Between stomach and large intestine'],
    primaryFunction: 'Completes enzymatic chemical digestion (in the duodenum) and absorbs ~90% of all nutrients and minerals into the bloodstream and lacteals',
    acceptedFunctions: ['Primary site of enzymatic digestion and nutrient absorption', 'Absorbs 90% of nutrients'],
    keyMetricOrFact: '~6 meters (20 ft) long • Circular folds, Villi, and Microvilli (Brush Border) amplify absorptive surface area',
    notableFact:
      'Divided sequentially into the Duodenum (which receives chyme, pancreatic enzymes, and bile), the Jejunum, and the Ileum, the small intestine uses finger-like villi and microscopic microvilli to perform ~90% of all nutrient absorption in the human digestive tract.',
  },
  {
    id: 'pancreas-islets-of-langerhans',
    name: 'Pancreas (Exocrine Acini & Islets of Langerhans)',
    altNames: ['Pancreas', 'Islets of Langerhans'],
    system: 'Digestive, Renal & Endocrine',
    location: 'Retroperitoneal Upper Abdomen (Head nestled in the C-loop of the Duodenum; Tail extending to the Spleen)',
    acceptedLocations: ['Behind the stomach', 'C-loop of duodenum', 'Retroperitoneal abdomen'],
    primaryFunction: 'Dual gland: Exocrine acini secrete bicarbonate and digestive enzymes (amylase, lipase, proteases); Endocrine islets secrete Insulin and Glucagon',
    acceptedFunctions: ['Secretes insulin glucagon and digestive enzymes', 'Regulates blood glucose and digestion'],
    keyMetricOrFact: 'Beta (β) cells secrete Insulin (lowers blood glucose) • Alpha (α) cells secrete Glucagon (raises blood glucose)',
    notableFact:
      'The pancreas is both a major digestive exocrine gland (pumping alkaline bicarbonate and enzymes into the duodenum) and a vital endocrine organ whose Islets of Langerhans maintain blood sugar homeostasis via antagonistic hormones Insulin (β-cells) and Glucagon (α-cells).',
  },
  {
    id: 'nephron-kidney',
    name: 'Kidney & the Nephron (Glomerulus / Loop of Henle)',
    altNames: ['Kidney', 'Nephron', 'Glomerulus', 'Loop of Henle'],
    system: 'Digestive, Renal & Endocrine',
    location: 'Retroperitoneal Posterior Abdominal Wall (T12–L3, one on each side of the Spine)',
    acceptedLocations: ['Retroperitoneal posterior abdomen', 'Flanks of spine T12 to L3'],
    primaryFunction: 'Filters ~180 liters of blood plasma daily to excrete metabolic waste (urea/creatinine) and regulate blood pressure, electrolytes, and pH',
    acceptedFunctions: ['Filters blood plasma and regulates fluid electrolyte balance', 'Functional unit of the kidney'],
    keyMetricOrFact: '~1 Million Nephrons per kidney • Secretes Erythropoietin (EPO) and Renin (RAAS blood pressure pathway)',
    notableFact:
      'Each kidney contains ~1 million microscopic filtering units called nephrons (comprising Bowman’s capsule, the glomerulus, proximal/distal tubules, and the countercurrent Loop of Henle) that filter the body’s entire plasma volume ~60 times every day.',
  },
  {
    id: 'pituitary-gland-hypophysis',
    name: 'Pituitary Gland (Hypophysis / "Master Gland")',
    altNames: ['Pituitary Gland', 'Hypophysis', 'Master Gland'],
    system: 'Digestive, Renal & Endocrine',
    location: 'Sella Turcica of the Sphenoid Bone at the Base of the Brain (Connected to the Hypothalamus)',
    acceptedLocations: ['Sella turcica of sphenoid bone', 'Base of the brain'],
    primaryFunction: 'Anterior lobe secretes GH, TSH, ACTH, FSH, LH & Prolactin; Posterior lobe releases hypothalamic Oxytocin & ADH (Vasopressin)',
    acceptedFunctions: ['Master endocrine gland controlling other hormone glands', 'Secretes growth hormone TSH ACTH oxytocin ADH'],
    keyMetricOrFact: 'Pea-sized (~0.5 g) in the bony Sella Turcica ("Turkish Saddle") • Divided into Anterior (Adenohypophysis) & Posterior (Neurohypophysis)',
    notableFact:
      'Nicknamed the "Master Endocrine Gland" because its tropic hormones govern the thyroid, adrenal cortex, and gonads, the pea-sized pituitary sits protected inside a saddle-shaped depression of the sphenoid bone called the sella turcica.',
  },
  {
    id: 'thyroid-parathyroid-glands',
    name: 'Thyroid & Parathyroid Glands',
    altNames: ['Thyroid Gland', 'Thyroid', 'Parathyroid Glands'],
    system: 'Digestive, Renal & Endocrine',
    location: 'Anterior Neck (Butterfly-shaped gland wrapping the Trachea just below the Laryngeal Thyroid Cartilage)',
    acceptedLocations: ['Anterior neck below larynx', 'In front of the trachea'],
    primaryFunction: 'Thyroid secretes iodine-based T3 & T4 (basal metabolic rate) and Calcitonin; 4 posterior Parathyroid glands secrete PTH to raise blood calcium',
    acceptedFunctions: ['Regulates basal metabolic rate and blood calcium levels', 'Secretes T3 T4 calcitonin and PTH'],
    keyMetricOrFact: 'Only endocrine gland requiring dietary Iodine to synthesize hormones (Thyroxine T4 & Triiodothyronine T3)',
    notableFact:
      'Shaped like a butterfly across the front of the windpipe, the thyroid uses dietary iodine to manufacture T3 and T4 (controlling cellular metabolic rate across the body), while four tiny parathyroid glands on its back strictly regulate blood calcium (Ca²⁺) levels.',
  },
  {
    id: 'adrenal-glands-suprarenal',
    name: 'Adrenal (Suprarenal) Glands',
    altNames: ['Adrenal Glands', 'Suprarenal Glands', 'Adrenal Cortex and Medulla'],
    system: 'Digestive, Renal & Endocrine',
    location: 'Retroperitoneal Superior Pole of each Kidney',
    acceptedLocations: ['Atop each kidney', 'Superior pole of the kidneys'],
    primaryFunction: 'Outer Adrenal Cortex secretes Cortisol (stress/glucose) & Aldosterone (Na⁺/BP); Inner Adrenal Medulla secretes Epinephrine & Norepinephrine ("fight-or-flight")',
    acceptedFunctions: ['Secretes adrenaline cortisol and aldosterone for stress and blood pressure', 'Fight or flight hormones'],
    keyMetricOrFact: 'Cortex = Steroid hormones (Aldosterone, Cortisol, Androgens) • Medulla = Catecholamines (Adrenaline / Noradrenaline)',
    notableFact:
      'Sitting like triangular caps atop each kidney, each adrenal gland is really two glands in one: an outer steroid-producing cortex essential for life (aldosterone and cortisol) and an inner neural-crest-derived medulla that floods the blood with adrenaline during sympathetic "fight-or-flight" responses.',
  },
  {
    id: 'gallbladder-bile-duct',
    name: 'Gallbladder & Common Bile Duct',
    altNames: ['Gallbladder', 'Cholecyst', 'Bile Duct'],
    system: 'Digestive, Renal & Endocrine',
    location: 'Visceral Undersurface of the Right Lobe of the Liver',
    acceptedLocations: ['Beneath the right lobe of the liver', 'Right upper abdomen'],
    primaryFunction: 'Stores, concentrates, and releases liver-produced bile into the duodenum (in response to the hormone CCK) to emulsify dietary fats',
    acceptedFunctions: ['Stores and concentrates bile to emulsify fats', 'Releases bile into duodenum'],
    keyMetricOrFact: 'Triggered to contract by the duodenal hormone Cholecystokinin (CCK) when fatty chyme enters the small intestine',
    notableFact:
      'While the liver manufactures bile continuously, the pear-shaped gallbladder stores and concentrates it up to 10-fold between meals, contracting on command from the hormone cholecystokinin (CCK) to emulsify dietary lipids in the duodenum.',
  },

  // ==========================================================================
  // 5. IMMUNE, LYMPHATIC & INTEGUMENTARY SYSTEM (5)
  // ==========================================================================
  {
    id: 'skin-integument-epidermis-dermis',
    name: 'Skin (Integument: Epidermis, Dermis & Hypodermis)',
    altNames: ['Skin', 'Integument', 'Epidermis and Dermis'],
    system: 'Immune, Lymphatic & Integumentary',
    location: 'External Surface Covering of the Entire Human Body',
    acceptedLocations: ['External covering of body', 'Body surface'],
    primaryFunction: 'Provides physical barrier immunity, thermoregulation (eccrine sweat & vasodilation), tactile sensation, and UV-driven Vitamin D3 synthesis',
    acceptedFunctions: ['Barrier protection thermoregulation and Vitamin D synthesis', 'Largest organ of the body'],
    keyMetricOrFact: 'Largest organ of the human body by surface area (~1.5–2 m²) and total weight (~15% of body mass)',
    notableFact:
      'The skin is the largest organ of the human body, consisting of an avascular waterproof outer Epidermis (keratinocytes and UV-shielding melanocytes) and a vascular collagen-rich Dermis housing sweat glands, hair follicles, and mechanoreceptors.',
  },
  {
    id: 'spleen-lymphatic',
    name: 'Spleen',
    altNames: ['Spleen'],
    system: 'Immune, Lymphatic & Integumentary',
    location: 'Left Upper Quadrant of the Abdomen (Protected behind Ribs 9–11, lateral to the Stomach)',
    acceptedLocations: ['Left upper quadrant of abdomen', 'Behind stomach under left ribs'],
    primaryFunction: 'Red pulp filters and recycles aged/damaged red blood cells and stores platelets; White pulp mounts adaptive B- and T-cell immune responses against blood-borne pathogens',
    acceptedFunctions: ['Filters blood recycles old red blood cells and mounts immune response', 'Largest lymphatic organ'],
    keyMetricOrFact: 'Largest secondary lymphoid organ in the human body (~150 g) • Divided into Red Pulp and White Pulp',
    notableFact:
      'Unlike lymph nodes (which filter lymph fluid), the spleen filters the blood itself: its mechanical "red pulp" culls senescent erythrocytes and recycles their iron, while its lymphoid "white pulp" detects blood-borne bacteria and viruses.',
  },
  {
    id: 'thymus-t-lymphocytes',
    name: 'Thymus Gland & T-Lymphocytes',
    altNames: ['Thymus', 'Thymus Gland', 'T-Cells', 'T-Lymphocytes'],
    system: 'Immune, Lymphatic & Integumentary',
    location: 'Anterior Superior Mediastinum (Behind the Sternum and in front of the Great Vessels of the Heart)',
    acceptedLocations: ['Anterior superior mediastinum', 'Behind the sternum above the heart'],
    primaryFunction: 'Primary lymphoid organ where bone-marrow-derived precursor cells mature and undergo positive/negative selection into self-tolerant T-cells',
    acceptedFunctions: ['Maturation and selection of T-lymphocytes', 'Trains T-cells of adaptive immune system'],
    keyMetricOrFact: 'Largest and most active during infancy and childhood, then gradually involutes into fatty tissue after puberty',
    notableFact:
      'The letter "T" in T-cell stands for Thymus: this bilobed primary lymphoid organ behind the breastbone acts as a school for T-lymphocytes, eliminating any T-cells that react against the body’s own proteins (preventing autoimmunity) and peaking in size during childhood before shrinking after puberty.',
  },
  {
    id: 'red-bone-marrow-hematopoiesis',
    name: 'Red Bone Marrow & Hematopoietic Stem Cells',
    altNames: ['Red Bone Marrow', 'Bone Marrow', 'Hematopoiesis'],
    system: 'Immune, Lymphatic & Integumentary',
    location: 'Spongy (Trabecular) Bone of the Axial Skeleton (Pelvis, Sternum, Ribs, Vertebrae, Skull) & Proximal Femur/Humerus',
    acceptedLocations: ['Spongy bone of pelvis sternum ribs vertebrae', 'Trabecular bone'],
    primaryFunction: 'Produces all cellular components of blood (hematopoiesis): erythrocytes, platelets (from megakaryocytes), granulocytes, and B/T lymphocyte precursors',
    acceptedFunctions: ['Produces all red blood cells white blood cells and platelets', 'Hematopoiesis and B-cell maturation'],
    keyMetricOrFact: 'Produces ~200 billion new red blood cells and ~100 billion white blood cells every single day',
    notableFact:
      'Residing within the trabecular meshwork of flat bones (especially the iliac crest of the pelvis, sternum, and vertebrae) in adults, multipotent hematopoietic stem cells in red bone marrow manufacture hundreds of billions of new blood and immune cells daily and serve as the maturation site of B-lymphocytes ("B" for Bone marrow / Bursa).',
  },
  {
    id: 'thoracic-duct-lymph-nodes',
    name: 'Thoracic Duct & Lymphatic Vessels',
    altNames: ['Thoracic Duct', 'Lymphatic System', 'Cisterna Chyli'],
    system: 'Immune, Lymphatic & Integumentary',
    location: 'Ascends from the Cisterna Chyli (L1–L2) through the Aortic Hiatus to empty into the Left Subclavian / Internal Jugular Vein Junction',
    acceptedLocations: ['Along spinal column to left subclavian vein', 'Posterior mediastinum'],
    primaryFunction: 'Collects ~3 liters of excess interstitial fluid (lymph) and absorbed dietary chylomicron fats daily from ~75% of the body and returns it to the venous bloodstream',
    acceptedFunctions: ['Drains lymph fluid from three-quarters of the body into the left subclavian vein'],
    keyMetricOrFact: 'Largest lymphatic vessel in the human body (drains everything except the right upper quadrant)',
    notableFact:
      'Originating at the dilated cisterna chyli in the abdomen, the thoracic duct is the body’s main lymphatic trunk, filtering interstitial fluid through hundreds of immune-surveillance lymph nodes before returning it to the venous circulation at the left venous angle in the neck.',
  },
];

export function getAnatomyBySystem(systemFilter: 'All' | BodySystem = 'All'): AnatomyItemData[] {
  if (systemFilter === 'All') return ANATOMY_DATA;
  return ANATOMY_DATA.filter((item) => item.system === systemFilter);
}
