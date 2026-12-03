namespace $ {

	export class $bog_bazabench_monitor_board extends $giper_baza_entity.with({
		Checks: $giper_baza_list_link.to( ()=> $bog_bazabench_monitor_check ),
	}) {}

}
