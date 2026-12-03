namespace $ {

	export class $bog_bazabench_slot_queue extends $giper_baza_entity.with({
		Requests: $giper_baza_list_link.to( ()=> $bog_bazabench_slot_request ),
	}) {}

}
