namespace $ {

	export class $bog_bazabench_monitor_check extends $giper_baza_entity.with({
		Agent: $giper_baza_atom_text,
		Target: $giper_baza_atom_text,
		Status: $giper_baza_atom_text,
		Latency: $giper_baza_atom_real,
		Tick: $giper_baza_atom_real,
	}) {}

}
