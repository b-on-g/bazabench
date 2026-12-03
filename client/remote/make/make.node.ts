namespace $ {

	export type $bog_bazabench_client_kind = 'node' | 'browser'

	export function $bog_bazabench_client_remote_make( kind: $bog_bazabench_client_kind, master: string, index: number, fallback = [] as readonly string[] ) {
		const Client = kind === 'browser' ? $bog_bazabench_client_remote_browser : $bog_bazabench_client_remote_node
		return Client.make({ master: ()=> master, index: ()=> index, fallback: ()=> fallback })
	}

}
