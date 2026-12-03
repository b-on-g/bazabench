namespace $ {

	export class $bog_bazabench_slot_schedule extends $giper_baza_entity.with({
		Places: $giper_baza_list_link.to( ()=> $bog_bazabench_slot_place ),
	}) {}

}
