namespace $ {

	export class $bog_bazabench_catalog_shop extends $giper_baza_entity.with({
		Products: $giper_baza_list_link.to( ()=> $bog_bazabench_catalog_product ),
	}) {}

}
