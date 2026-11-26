// Functional muscle chains — authored mapping from Z-Anatomy muscle names to chains.
// Patterns are regexes tested against the base English name (lowercase, side stripped). First match wins.
// Colors are also used for the activation heat map. Names FR/EN for UI.
window.CHAINS = [
  { id: 'deep_core', color: '#ef4444', en: 'Deep core', fr: 'Core profond',
    patterns: ['psoas', 'iliacus', 'diaphragm', 'transversus abdominis', 'multifidus', 'pubococcygeus', 'iliococcygeus', 'coccygeus', 'pubo-analis', 'levator ani', 'quadratus lumborum', 'longus colli', 'longus capitis', 'scalenus', 'interspinales', 'intertransversarii'] },
  { id: 'posterior', color: '#3b82f6', en: 'Posterior chain', fr: 'Chaîne postérieure',
    patterns: ['gastrocnemius', 'soleus', 'plantaris', 'biceps femoris', 'semitendinosus', 'semimembranosus', 'gluteus maximus', 'iliocostalis', 'longissimus', 'spinalis', 'semispinalis', 'splenius', 'erector', 'occipitalis', 'epicranial', 'plantar', 'flexor hallucis longus', 'flexor digitorum longus', 'tibialis posterior'] },
  { id: 'anterior', color: '#f97316', en: 'Anterior chain', fr: 'Chaîne antérieure',
    patterns: ['tibialis anterior', 'extensor digitorum longus', 'extensor hallucis', 'rectus femoris', 'vastus', 'sartorius', 'gracilis', 'rectus abdominis', 'pyramidalis', 'pectoralis', 'sternocleidomastoid', 'sternohyoid', 'omohyoid', 'thyrohyoid', 'frontalis', 'orbicularis oris', 'zygomaticus', 'levator labii', 'nasalis', 'mentalis', 'buccinator', 'masseter', 'temporalis', 'digastric', 'mylohyoid', 'geniohyoid'] },
  { id: 'lateral', color: '#22c55e', en: 'Lateral chain', fr: 'Chaîne latérale',
    patterns: ['fibularis', 'gluteus medius', 'gluteus minimus', 'tensor fascia', 'abdominal oblique', 'intercostal', 'serratus posterior', 'levator scapulae', 'quadratus lumborum', 'iliotibial'] },
  { id: 'spiral', color: '#a855f7', en: 'Spiral chain', fr: 'Chaîne en spirale',
    patterns: ['serratus anterior', 'rhomboid', 'trapezius', 'latissimus', 'teres major', 'subscapularis', 'pronator', 'supinator'] },
  { id: 'arm', color: '#eab308', en: 'Arm lines', fr: 'Lignes du bras',
    patterns: ['deltoid', 'supraspinatus', 'infraspinatus', 'teres minor', 'biceps', 'triceps', 'brachialis', 'brachioradialis', 'coracobrachialis', 'anconeus', 'extensor carpi', 'flexor carpi', 'extensor digitorum', 'flexor digitorum', 'palmaris', 'pollicis', 'interossei', 'lumbrical', 'opponens', 'flexor digiti', 'extensor indicis', 'extensor digiti', 'abductor'] },
];
// residual (unmapped muscles, e.g. tiny facial/eye parts) fall back to this
window.CHAIN_FALLBACK = { id: 'other', color: '#9ca3af', en: 'Other', fr: 'Autre' };
