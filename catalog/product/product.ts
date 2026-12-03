namespace $ {

	export class $bog_bazabench_catalog_product extends $giper_baza_entity.with({
		Title: $giper_baza_atom_text,
		Price: $giper_baza_atom_real,
		Description: $giper_baza_atom_text,
		Image: $giper_baza_atom_text,
		Stock: $giper_baza_atom_real,
	}) {}

}
