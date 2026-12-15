import catalogue from '../../../shared/catalog/indian_drugs_catalog.json';

function normalize(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export const supportedMedicines = catalogue.map((drug) => ({
  ...drug,
  displayStrength: drug.requires_formulation_verification ? 'Verify strength' : drug.strength,
  searchText: normalize([drug.brand_name, drug.generic_name, ...drug.aliases,
    drug.requires_formulation_verification ? '' : drug.strength, drug.form].join(' ')),
}));

export function searchCatalogue(query) {
  const terms = normalize(query).split(' ').filter(Boolean);
  return supportedMedicines.filter((drug) => terms.every((term) => drug.searchText.includes(term)));
}
