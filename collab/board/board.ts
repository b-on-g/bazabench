namespace $ {

	export class $bog_bazabench_collab_board extends $giper_baza_entity.with({
		Tasks: $giper_baza_list_link.to( ()=> $bog_bazabench_collab_task ),
	}) {}

}
