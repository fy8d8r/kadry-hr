function formatPassport(v) {
  const d = v.replace(/\D/g, '').slice(0, 10);
  return d.length > 4 ? d.slice(0, 4) + ' ' + d.slice(4) : d;
}

function formatPhone(v) {
  let d = v.replace(/\D/g, '');
  if (d[0] === '7' || d[0] === '8') d = d.slice(1);
  d = d.slice(0, 10);
  if (!d.length) return '';
  let out = '+7 (' + d.slice(0, 3);
  if (d.length > 3) out += ') ' + d.slice(3, 6);
  if (d.length > 6) out += '-' + d.slice(6, 8);
  if (d.length > 8) out += '-' + d.slice(8, 10);
  return out;
}

const masks = { passport: formatPassport, phone: formatPhone };

document.querySelectorAll('[data-mask]').forEach(input => {
  const fn = masks[input.dataset.mask];
  input.addEventListener('input', () => { input.value = fn(input.value); });
});