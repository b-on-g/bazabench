namespace $ {

	export type $bog_bazabench_collab_edit = { index: number, field: 'Title' | 'Status' | 'Note', value: string }

	export class $bog_bazabench_collab_client extends $mol_object2 {

		tasks( land: string ) {
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) ).Data( $bog_bazabench_collab_board ).Tasks()?.remote_list() ?? []
		}

		fill( items: number ) {

			this.$.$giper_baza_auth.current().pass()
			const land = this.$.$giper_baza_glob.land_grab([[ null, $giper_baza_rank_post( 'just' ) ]])
			const list = land.Data( $bog_bazabench_collab_board ).Tasks( null )!

			for( let index = 0; index < items; ++ index ) {
				const task = list.make( null )
				task.Title( null )!.val( `Задача ${ index }` )
				task.Status( null )!.val( 'todo' )
				task.Note( null )!.val( '' )
			}

			return land
		}

		edit( land: string, edits: readonly $bog_bazabench_collab_edit[] ) {
			const tasks = this.tasks( land )
			for( const edit of edits ) tasks[ edit.index ][ edit.field ]( null )!.val( edit.value )
			return this.$.$giper_baza_glob.Land( new $giper_baza_link( land ) )
		}

		read( land: string, index: number, field: $bog_bazabench_collab_edit['field'] ) {
			return this.tasks( land )[ index ]?.[ field ]()?.val() ?? null
		}

		opened( land: string, items: number ) {
			const tasks = this.tasks( land )
			return tasks.length >= items && tasks.every( task => task.Title()?.val() !== undefined )
		}

		has( land: string, edits: readonly $bog_bazabench_collab_edit[] ) {
			const tasks = this.tasks( land )
			return edits.every( edit => tasks[ edit.index ]?.[ edit.field ]()?.val() === edit.value )
		}

	}

}
