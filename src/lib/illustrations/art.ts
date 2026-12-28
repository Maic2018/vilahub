/**
 * Desenhos no lugar dos emojis (mesmo estilo das taças do Réveillon): traço arredondado da cor escura de cada
 * desenho, cores chapadas e um brilho branco. Tudo em viewBox 0 0 64 64, sem gradientes com id (o mesmo desenho
 * aparece centenas de vezes nos alfinetes do mapa e ids repetidos quebrariam).
 *
 * A chave é o próprio emoji (sem o seletor de variação U+FE0F): os dados continuam com emoji e o desenho entra na
 * hora de mostrar. Emoji sem desenho continua emoji.
 */

const S = 'stroke-linecap="round" stroke-linejoin="round"';
const shine = (d: string) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" ${S}/>`;

const ART: Record<string, string> = {
	// ⭐ Turismo
	'⭐': `<path d="M32 6l7.6 15.4 17 2.5-12.3 12 2.9 16.9L32 44.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="#facc15" stroke="#b45309" stroke-width="3" ${S}/>${shine('M24 26l4-1')}`,
	// 🛍️ Comércio
	'🛍': `<path d="M14 22h36l-3 34H17z" fill="#8b5cf6" stroke="#4c1d95" stroke-width="3" ${S}/><path d="M24 26v-8a8 8 0 0 1 16 0v8" fill="none" stroke="#4c1d95" stroke-width="3" ${S}/><circle cx="24" cy="27" r="2.2" fill="#4c1d95"/><circle cx="40" cy="27" r="2.2" fill="#4c1d95"/>${shine('M19 34l-1 12')}`,
	// 🍽️ Bares e restaurantes
	'🍽': `<circle cx="32" cy="34" r="20" fill="#fff" stroke="#9d174d" stroke-width="3"/><circle cx="32" cy="34" r="12" fill="#fce7f3" stroke="#db2777" stroke-width="2"/><path d="M8 10v14a4 4 0 0 0 4 4v26M12 10v12M16 10v14a4 4 0 0 1-4 4" fill="none" stroke="#9d174d" stroke-width="3" ${S}/><path d="M56 54V10c-5 3-6 12-6 20h6" fill="#fbcfe8" stroke="#9d174d" stroke-width="3" ${S}/>`,
	// 🔧 Serviços
	'🔧': `<path d="M44 8a12 12 0 0 0-11 16L10 47a5 5 0 0 0 7 7l23-23a12 12 0 0 0 16-11l-7 4-6-2-2-6z" fill="#67e8f9" stroke="#155e75" stroke-width="3" ${S}/>${shine('M38 16a7 7 0 0 1 4-4')}`,
	// 🏥 Saúde
	'🏥': `<rect x="8" y="8" width="48" height="48" rx="12" fill="#fff" stroke="#991b1b" stroke-width="3"/><path d="M27 18h10v9h9v10h-9v9H27v-9h-9V27h9z" fill="#ef4444" stroke="#991b1b" stroke-width="2.5" ${S}/>`,
	// 🎓 Educação
	'🎓': `<path d="M4 26L32 14l28 12-28 12z" fill="#facc15" stroke="#854d0e" stroke-width="3" ${S}/><path d="M16 32v12c0 5 7 8 16 8s16-3 16-8V32l-16 7z" fill="#fde68a" stroke="#854d0e" stroke-width="3" ${S}/><path d="M54 28v14" stroke="#854d0e" stroke-width="3" ${S}/><circle cx="54" cy="45" r="3" fill="#dc2626" stroke="#854d0e" stroke-width="2"/>`,
	// 🛐 Igrejas e templos: pomba da paz
	'🛐': `<path d="M8 36c8-2 14-8 18-16 4 6 10 9 18 9l12-7-4 10c0 10-10 18-24 18-8 0-14-2-18-6l6-2c-4-1-7-3-8-6z" fill="#fff" stroke="#5b21b6" stroke-width="3" ${S}/><path d="M26 20c-2-6 0-12 6-14-1 6 2 10 6 13" fill="#ede9fe" stroke="#5b21b6" stroke-width="3" ${S}/><circle cx="47" cy="27" r="1.8" fill="#5b21b6"/><path d="M56 22l6-1-5 4" fill="#f59e0b" stroke="#b45309" stroke-width="2" ${S}/>`,
	// 🏛️ Serviços públicos
	'🏛': `<path d="M6 24L32 8l26 16z" fill="#cbd5e1" stroke="#334155" stroke-width="3" ${S}/><path d="M12 28h40M10 54h44M8 58h48" stroke="#334155" stroke-width="3" ${S}/><path d="M16 30v22M26 30v22M38 30v22M48 30v22" stroke="#64748b" stroke-width="5" ${S}/>`,
	// 🌳 Praças e lazer
	'🌳': `<path d="M28 40h8v18h-8z" fill="#a16207" stroke="#713f12" stroke-width="3" ${S}/><path d="M32 6c-9 0-15 6-15 13-6 2-9 7-9 12 0 8 7 13 15 13h18c8 0 15-5 15-13 0-5-3-10-9-12 0-7-6-13-15-13z" fill="#4ade80" stroke="#166534" stroke-width="3" ${S}/>${shine('M22 18c1-4 4-6 8-7')}`,
	// 📍 Pontos de encontro / local
	'📍': `<path d="M32 60S12 38 12 24a20 20 0 0 1 40 0c0 14-20 36-20 36z" fill="#f43f5e" stroke="#9f1239" stroke-width="3" ${S}/><circle cx="32" cy="24" r="8" fill="#fff" stroke="#9f1239" stroke-width="2.5"/>${shine('M20 20a12 12 0 0 1 6-8')}`,
	// 💕 Para um date
	'💕': `<path d="M24 54S6 42 6 28a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 14-18 26-18 26z" fill="#f472b6" stroke="#9d174d" stroke-width="3" ${S}/><path d="M46 32s-9-6-9-13a5 5 0 0 1 9-2 5 5 0 0 1 9 2c0 7-9 13-9 13z" fill="#fb7185" stroke="#9d174d" stroke-width="2.5" ${S}/>${shine('M12 26a5 5 0 0 1 5-4')}`,
	// 🌙 Noite agitada
	'🌙': `<path d="M40 8a24 24 0 1 0 16 38A20 20 0 0 1 40 8z" fill="#fde047" stroke="#a16207" stroke-width="3" ${S}/><path d="M50 12l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#fff" stroke="#a16207" stroke-width="1.5" ${S}/>${shine('M16 30a16 16 0 0 1 6-12')}`,
	// 👨‍👩‍👧 Com crianças: balões
	'👨‍👩‍👧': `<path d="M22 40l6 20M42 38l-6 22M32 36v24" stroke="#64748b" stroke-width="2" ${S}/><ellipse cx="20" cy="24" rx="11" ry="13" fill="#f87171" stroke="#991b1b" stroke-width="3"/><ellipse cx="44" cy="22" rx="11" ry="13" fill="#60a5fa" stroke="#1e3a8a" stroke-width="3"/><ellipse cx="32" cy="28" rx="10" ry="12" fill="#facc15" stroke="#a16207" stroke-width="3"/>${shine('M15 18a6 6 0 0 1 4-4')}${shine('M28 22a5 5 0 0 1 3-3')}`,
	// 🏃 Corrida: tênis
	'🏃': `<path d="M6 44c0-6 2-14 6-20l10 4c4 2 8 2 11 0l3-6c8 6 18 10 22 14 3 3 2 10-4 10H12c-4 0-6-1-6-2z" fill="#fb7185" stroke="#9f1239" stroke-width="3" ${S}/><path d="M6 46h50" stroke="#9f1239" stroke-width="3" ${S}/><path d="M6 46c0 4 2 6 6 6h40c4 0 6-2 6-6" fill="#fff" stroke="#9f1239" stroke-width="3" ${S}/><path d="M26 30l4 4M31 27l4 4M36 25l3 4" stroke="#fff" stroke-width="2.5" ${S}/>`,
	// 🎄 Natal
	'🎄': `<path d="M32 6L18 26h7L12 42h9L8 56h48L43 42h9L39 26h7z" fill="#22c55e" stroke="#14532d" stroke-width="3" ${S}/><path d="M28 56h8v6h-8z" fill="#a16207" stroke="#713f12" stroke-width="2.5"/><circle cx="26" cy="34" r="2.6" fill="#ef4444"/><circle cx="38" cy="46" r="2.6" fill="#facc15"/><circle cx="24" cy="50" r="2.6" fill="#60a5fa"/><path d="M32 2l1.6 3.6 3.8.4-2.9 2.6.9 3.8L32 10.4l-3.4 2 .9-3.8L26.6 6l3.8-.4z" fill="#facc15" stroke="#a16207" stroke-width="1.5" ${S}/>`,
	// 🥂 Réveillon (as taças do canto, sem as bolhas animadas)
	'🥂': `<g transform="rotate(14 22 40)"><path d="M14 8h14l-2 22a5 5 0 0 1-10 0z" fill="#fff" fill-opacity=".6" stroke="#b45309" stroke-width="2.5" ${S}/><path d="M15.2 15h11.6l-1.4 15a4.2 4.2 0 0 1-8.6 0z" fill="#fbbf24"/><path d="M21 35v17" stroke="#b45309" stroke-width="2.5"/><ellipse cx="21" cy="53" rx="6" ry="2" fill="#b45309"/></g><g transform="rotate(-14 42 40)"><path d="M36 8h14l-2 22a5 5 0 0 1-10 0z" fill="#fff" fill-opacity=".6" stroke="#b45309" stroke-width="2.5" ${S}/><path d="M37.2 15h11.6l-1.4 15a4.2 4.2 0 0 1-8.6 0z" fill="#fbbf24"/><path d="M43 35v17" stroke="#b45309" stroke-width="2.5"/><ellipse cx="43" cy="53" rx="6" ry="2" fill="#b45309"/></g><path d="M32 0l1.8 4.6 4.6 1.8-4.6 1.8L32 12.8l-1.8-4.6-4.6-1.8 4.6-1.8z" fill="#facc15"/>`,
	// 📅 Agenda / eventos
	'📅': `<rect x="8" y="12" width="48" height="44" rx="8" fill="#fff" stroke="#3730a3" stroke-width="3"/><path d="M8 20a8 8 0 0 1 8-8h32a8 8 0 0 1 8 8v6H8z" fill="#818cf8" stroke="#3730a3" stroke-width="3" ${S}/><path d="M20 6v12M44 6v12" stroke="#3730a3" stroke-width="3" ${S}/><g fill="#a5b4fc"><rect x="16" y="32" width="7" height="6" rx="1.5"/><rect x="28.5" y="32" width="7" height="6" rx="1.5"/><rect x="16" y="43" width="7" height="6" rx="1.5"/><rect x="28.5" y="43" width="7" height="6" rx="1.5"/></g><rect x="41" y="32" width="7" height="6" rx="1.5" fill="#ec4899"/>`,
	// 📤 Compartilhar
	'📤': `<path d="M10 36h12l4 8h12l4-8h12v16a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#a5b4fc" stroke="#3730a3" stroke-width="3" ${S}/><path d="M32 36V8M22 18l10-10 10 10" fill="none" stroke="#db2777" stroke-width="4" ${S}/>`,
	// 🗺️ Mapa
	'🗺': `<path d="M6 14l16-6 20 6 16-6v42l-16 6-20-6-16 6z" fill="#bbf7d0" stroke="#166534" stroke-width="3" ${S}/><path d="M22 8v42M42 14v42" stroke="#166534" stroke-width="2.5"/><path d="M12 38c6-2 8-10 16-8s10 10 18 2" fill="none" stroke="#3b82f6" stroke-width="3" ${S}/><path d="M48 22a4 4 0 0 1 4 4c0 4-4 8-4 8s-4-4-4-8a4 4 0 0 1 4-4z" fill="#f43f5e" stroke="#9f1239" stroke-width="2"/>`,
	// 📋 Lista / lugares
	'📋': `<rect x="12" y="10" width="40" height="48" rx="6" fill="#fde68a" stroke="#92400e" stroke-width="3"/><rect x="22" y="5" width="20" height="10" rx="3" fill="#fff" stroke="#92400e" stroke-width="3"/><path d="M20 28h24M20 38h24M20 48h14" stroke="#92400e" stroke-width="3" ${S}/>`,
	// 💬 Conversa / WhatsApp
	'💬': `<path d="M8 14a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H26L14 56V44a6 6 0 0 1-6-6z" fill="#fff" stroke="#3730a3" stroke-width="3" ${S}/><circle cx="21" cy="26" r="3.2" fill="#818cf8"/><circle cx="32" cy="26" r="3.2" fill="#ec4899"/><circle cx="43" cy="26" r="3.2" fill="#818cf8"/>`,
	// 📞 Ligar
	'📞': `<path d="M16 6l10 2 4 12-6 4c3 7 8 12 15 15l4-6 12 4 2 10c0 5-4 9-9 9C28 56 8 36 8 15c0-5 4-9 8-9z" fill="#4ade80" stroke="#14532d" stroke-width="3" ${S}/>${shine('M14 16c0 6 2 12 6 17')}`,
	// 🧭 Como chegar
	'🧭': `<circle cx="32" cy="32" r="25" fill="#fff" stroke="#1e3a8a" stroke-width="3"/><path d="M32 12l7 20-7 20-7-20z" fill="#e2e8f0" stroke="#1e3a8a" stroke-width="2"/><path d="M32 12l7 20H25z" fill="#ef4444" stroke="#991b1b" stroke-width="2" ${S}/><circle cx="32" cy="32" r="3" fill="#1e3a8a"/>`,
	// ✅ Pronto
	'✅': `<rect x="8" y="8" width="48" height="48" rx="12" fill="#22c55e" stroke="#14532d" stroke-width="3"/><path d="M19 33l9 9 17-19" fill="none" stroke="#fff" stroke-width="6" ${S}/>`,
	// ➕ Adicionar
	'➕': `<circle cx="32" cy="32" r="25" fill="#ec4899" stroke="#9d174d" stroke-width="3"/><path d="M32 19v26M19 32h26" stroke="#fff" stroke-width="6" ${S}/>`,
	// ✏️ Editar
	'✏': `<path d="M44 8l12 12-30 30-15 3 3-15z" fill="#facc15" stroke="#854d0e" stroke-width="3" ${S}/><path d="M14 38l12 12M38 14l12 12" stroke="#854d0e" stroke-width="3"/><path d="M44 8l5-5 12 12-5 5z" fill="#f9a8d4" stroke="#854d0e" stroke-width="3" ${S}/><path d="M11 53l3-15 12 12z" fill="#fde68a" stroke="#854d0e" stroke-width="2.5" ${S}/>`,
	// 🏷️ Por tipo
	'🏷': `<path d="M8 10h22l26 26-20 20L10 30z" fill="#fb923c" stroke="#9a3412" stroke-width="3" ${S}/><circle cx="20" cy="22" r="4.5" fill="#fff" stroke="#9a3412" stroke-width="2.5"/>`,
	// 🏢 Vários lugares no mesmo prédio
	'🏢': `<rect x="14" y="6" width="36" height="52" rx="3" fill="#c7d2fe" stroke="#312e81" stroke-width="3"/><g fill="#fff" stroke="#312e81" stroke-width="1.5"><rect x="20" y="13" width="8" height="7"/><rect x="36" y="13" width="8" height="7"/><rect x="20" y="26" width="8" height="7"/><rect x="36" y="26" width="8" height="7"/><rect x="20" y="39" width="8" height="7"/><rect x="36" y="39" width="8" height="7"/></g><path d="M28 58V50h8v8" fill="#818cf8" stroke="#312e81" stroke-width="2.5"/>`,
	// ℹ️ Sobre
	'ℹ': `<circle cx="32" cy="32" r="25" fill="#60a5fa" stroke="#1e3a8a" stroke-width="3"/><circle cx="32" cy="19" r="4" fill="#fff"/><path d="M32 29v18" stroke="#fff" stroke-width="6" ${S}/>`,
	// Enfeites do clima Réveillon
	'🎆': `<g stroke="#ec4899" stroke-width="3" ${S}><path d="M32 6v12M32 46v12M6 32h12M46 32h12M14 14l8 8M42 42l8 8M50 14l-8 8M22 42l-8 8"/></g><circle cx="32" cy="32" r="6" fill="#facc15" stroke="#b45309" stroke-width="2"/>`,
	'🎇': `<path d="M14 58l22-30" stroke="#78716c" stroke-width="3" ${S}/><g stroke="#facc15" stroke-width="2.5" ${S}><path d="M40 8v8M40 32v8M24 24h8M48 24h8M29 13l5 5M46 30l5 5M51 13l-5 5M34 30l-5 5"/></g><circle cx="40" cy="24" r="4" fill="#fde68a"/>`,
	'✨': `<path d="M26 8l4.5 11.5L42 24l-11.5 4.5L26 40l-4.5-11.5L10 24l11.5-4.5z" fill="#facc15" stroke="#a16207" stroke-width="2.5" ${S}/><path d="M48 36l2.6 6.4L57 45l-6.4 2.6L48 54l-2.6-6.4L39 45l6.4-2.6z" fill="#fde68a" stroke="#a16207" stroke-width="2" ${S}/>`,
	'🍾': `<path d="M26 4h12v8H26z" fill="#d97706" stroke="#78350f" stroke-width="2.5"/><path d="M27 14h10v8c0 4 9 7 9 16v18a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V38c0-9 9-12 9-16z" fill="#16a34a" stroke="#14532d" stroke-width="3" ${S}/><path d="M27 14h10v8H27z" fill="#f59e0b"/><rect x="20" y="38" width="24" height="12" rx="2" fill="#fef3c7"/>`,
	'🕛': `<circle cx="32" cy="32" r="25" fill="#fff" stroke="#1f2937" stroke-width="3"/><path d="M32 32V14M32 32l1-1" stroke="#1f2937" stroke-width="4" ${S}/><g fill="#b45309"><circle cx="32" cy="11" r="2"/><circle cx="53" cy="32" r="2"/><circle cx="32" cy="53" r="2"/><circle cx="11" cy="32" r="2"/></g>`
};

// Enfeites de fundo dos climas (date, noite, crianças, corrida, Natal e tipos de lugar).
Object.assign(ART, {
	'❤': `<path d="M32 56S6 40 6 22a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 18-26 34-26 34z" fill="#f43f5e" stroke="#9f1239" stroke-width="3" ${S}/>${shine('M14 22a7 7 0 0 1 6-6')}`,
	'🎈': `<path d="M32 46c-2 6 4 8 0 16" fill="none" stroke="#64748b" stroke-width="2" ${S}/><ellipse cx="32" cy="24" rx="16" ry="19" fill="#f472b6" stroke="#9d174d" stroke-width="3"/><path d="M29 43h6l-3 4z" fill="#f472b6" stroke="#9d174d" stroke-width="2" ${S}/>${shine('M24 16a9 9 0 0 1 5-5')}`,
	'🎁': `<rect x="8" y="26" width="48" height="32" rx="4" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/><rect x="6" y="18" width="52" height="10" rx="3" fill="#f87171" stroke="#7f1d1d" stroke-width="3"/><path d="M32 18v40" stroke="#facc15" stroke-width="6"/><path d="M32 18c-4-10-16-10-14-2 1 3 8 3 14 2zM32 18c4-10 16-10 14-2-1 3-8 3-14 2z" fill="#facc15" stroke="#a16207" stroke-width="2.5" ${S}/>`,
	'❄': `<g stroke="#38bdf8" stroke-width="4" ${S}><path d="M32 6v52M9.5 19l45 26M9.5 45l45-26"/><path d="M26 10l6 6 6-6M26 54l6-6 6 6M10 28l8-2-2-8M54 36l-8 2 2 8M10 36l8 2-2 8M54 28l-8-2 2-8"/></g>`,
	'🔔': `<path d="M32 8c-11 0-16 9-16 20v10l-6 8h44l-6-8V28c0-11-5-20-16-20z" fill="#facc15" stroke="#a16207" stroke-width="3" ${S}/><circle cx="32" cy="52" r="5" fill="#f59e0b" stroke="#a16207" stroke-width="2.5"/><path d="M28 8a4 4 0 0 1 8 0" fill="none" stroke="#a16207" stroke-width="3"/>${shine('M22 30c0-6 2-11 6-14')}`,
	'🎶': `<path d="M22 48V14l30-6v34" fill="none" stroke="#6d28d9" stroke-width="4" ${S}/><path d="M22 14l30-6v8l-30 6z" fill="#6d28d9"/><ellipse cx="16" cy="48" rx="7" ry="5.5" fill="#a78bfa" stroke="#4c1d95" stroke-width="3"/><ellipse cx="46" cy="42" rx="7" ry="5.5" fill="#a78bfa" stroke="#4c1d95" stroke-width="3"/>`,
	'☕': `<path d="M10 24h36v14a16 16 0 0 1-16 16h-4a16 16 0 0 1-16-16z" fill="#fff" stroke="#78350f" stroke-width="3" ${S}/><path d="M46 28h4a7 7 0 0 1 0 14h-5" fill="none" stroke="#78350f" stroke-width="3" ${S}/><path d="M13 27h30" stroke="#92400e" stroke-width="4" ${S}/><path d="M22 6c-3 4 3 7 0 12M32 6c-3 4 3 7 0 12" fill="none" stroke="#a8a29e" stroke-width="2.5" ${S}/><path d="M8 58h40" stroke="#78350f" stroke-width="3" ${S}/>`,
	'🍕': `<path d="M8 12c16-6 32-6 48 0L32 58z" fill="#fde047" stroke="#a16207" stroke-width="3" ${S}/><path d="M8 12c16-6 32-6 48 0l-2 6c-14-5-30-5-44 0z" fill="#d97706" stroke="#a16207" stroke-width="2.5" ${S}/><circle cx="26" cy="26" r="4" fill="#dc2626"/><circle cx="38" cy="30" r="4" fill="#dc2626"/><circle cx="32" cy="42" r="3.5" fill="#dc2626"/>`,
	'🍻': `<path d="M8 18h26v34a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#fbbf24" stroke="#92400e" stroke-width="3" ${S}/><path d="M34 26h6a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6h-6" fill="none" stroke="#92400e" stroke-width="3"/><path d="M6 18a6 6 0 0 1 6-8 7 7 0 0 1 12-2 6 6 0 0 1 10 4 5 5 0 0 1 2 8H6z" fill="#fff" stroke="#92400e" stroke-width="2.5" ${S}/><path d="M16 28v20M26 28v20" stroke="#fff" stroke-opacity=".6" stroke-width="3" ${S}/>`,
	'📚': `<rect x="10" y="44" width="44" height="12" rx="2" fill="#60a5fa" stroke="#1e3a8a" stroke-width="3"/><rect x="14" y="31" width="40" height="13" rx="2" fill="#f472b6" stroke="#9d174d" stroke-width="3"/><rect x="8" y="18" width="40" height="13" rx="2" fill="#facc15" stroke="#a16207" stroke-width="3"/><path d="M14 50h34M20 37h28M14 24h28" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>`,
	'⚽': `<circle cx="32" cy="32" r="25" fill="#fff" stroke="#1f2937" stroke-width="3"/><path d="M32 22l9 6-3 11H26l-3-11z" fill="#1f2937"/><path d="M32 22V8M41 28l13-4M38 39l8 11M26 39l-8 11M23 28l-13-4" stroke="#1f2937" stroke-width="2.5"/>`,
	'🌼': `<g fill="#fff" stroke="#ca8a04" stroke-width="2.5"><ellipse cx="32" cy="14" rx="7" ry="10"/><ellipse cx="32" cy="50" rx="7" ry="10"/><ellipse cx="14" cy="32" rx="10" ry="7"/><ellipse cx="50" cy="32" rx="10" ry="7"/><ellipse cx="19" cy="19" rx="7" ry="10" transform="rotate(-45 19 19)"/><ellipse cx="45" cy="45" rx="7" ry="10" transform="rotate(-45 45 45)"/><ellipse cx="45" cy="19" rx="7" ry="10" transform="rotate(45 45 19)"/><ellipse cx="19" cy="45" rx="7" ry="10" transform="rotate(45 19 45)"/></g><circle cx="32" cy="32" r="9" fill="#facc15" stroke="#a16207" stroke-width="2.5"/>`,
	'🏅': `<path d="M18 4h10l8 22h-10zM46 4H36l-8 22h10z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="2.5" ${S}/><circle cx="32" cy="42" r="17" fill="#facc15" stroke="#a16207" stroke-width="3"/><path d="M32 33l2.8 5.8 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2-4.5-4.4 6.2-.9z" fill="#fde68a" stroke="#a16207" stroke-width="1.5" ${S}/>`,
	'🏁': `<path d="M12 6v54" stroke="#475569" stroke-width="4" ${S}/><path d="M12 8h42v28H12z" fill="#fff" stroke="#1f2937" stroke-width="3" ${S}/><g fill="#1f2937"><rect x="12" y="8" width="10.5" height="7"/><rect x="33" y="8" width="10.5" height="7"/><rect x="22.5" y="15" width="10.5" height="7"/><rect x="43.5" y="15" width="10.5" height="7"/><rect x="12" y="22" width="10.5" height="7"/><rect x="33" y="22" width="10.5" height="7"/><rect x="22.5" y="29" width="10.5" height="7"/><rect x="43.5" y="29" width="10.5" height="7"/></g>`,
	'📸': `<rect x="6" y="18" width="52" height="36" rx="7" fill="#818cf8" stroke="#312e81" stroke-width="3"/><path d="M22 18l4-8h12l4 8" fill="#c7d2fe" stroke="#312e81" stroke-width="3" ${S}/><circle cx="32" cy="36" r="11" fill="#fff" stroke="#312e81" stroke-width="3"/><circle cx="32" cy="36" r="5" fill="#312e81"/><circle cx="50" cy="26" r="2.5" fill="#facc15"/>`,
	'🛒': `<path d="M4 10h9l7 30h30l6-22H16" fill="none" stroke="#9a3412" stroke-width="3.5" ${S}/><path d="M17 18h39l-6 22H20z" fill="#fdba74" stroke="#9a3412" stroke-width="3" ${S}/><circle cx="24" cy="52" r="5" fill="#fff" stroke="#9a3412" stroke-width="3"/><circle cx="46" cy="52" r="5" fill="#fff" stroke="#9a3412" stroke-width="3"/>`
});
ART['🗓'] = ART['📅'];
ART['👟'] = ART['🏃'];
ART['🕊'] = ART['🛐'];

const VARIATION_SELECTOR = /\uFE0F/g;

/** Desenho do emoji (sem a tag <svg>), ou null se ainda não tiver. */
export const artFor = (emoji: string) => ART[emoji.replace(VARIATION_SELECTOR, '')] ?? null;

/** <svg> pronto para colar em HTML (balões e alfinetes do mapa). Sem desenho: o próprio emoji. */
export function artHtml(emoji: string, className = 'inline-block h-[1.15em] w-[1.15em] align-[-0.2em]') {
	const art = artFor(emoji);
	return art ? `<svg viewBox="0 0 64 64" class="${className}" aria-hidden="true">${art}</svg>` : emoji;
}

/** "💬 Fale conosco" → { emoji: '💬', text: 'Fale conosco' }; sem emoji no começo, emoji = null. */
export function splitLeadingEmoji(label: string): { emoji: string | null; text: string } {
	const match = label.match(/^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s*/u);
	return match ? { emoji: match[1], text: label.slice(match[0].length) } : { emoji: null, text: label };
}
