namespace $.$$ {

	type Line = Record< string, unknown >

	function full( meta: Line ) {
		const stamp = String( meta.stamp ?? '' ).replace( 'T', ' ' ).slice( 0, 16 )
		return [ meta.title, meta.place, meta.version, stamp ].filter( Boolean ).join( ' · ' )
	}

	function label( meta: Line ) {
		return [ meta.title ?? meta.place, $bog_bazabench_digest.day( meta.stamp ) ].filter( Boolean ).join( ' · ' )
	}

	export class $bog_bazabench_sheet extends $.$bog_bazabench_sheet {

		label() {
			return label( this.meta() as Line )
		}

		scenarios() {
			return ( ( this.meta() as Line ).scenarios ?? [] ) as string[]
		}

		@ $mol_mem_key
		lines_of( file: string ) {
			return this.$.$mol_fetch.text( this.reports() + file ).split( '\n' ).filter( Boolean ).map( line => JSON.parse( line ) as Line )
		}

		@ $mol_mem
		sections() {
			return $bog_bazabench_digest.split( this.lines_of( this.file() ), this.scenarios() )
		}

		@ $mol_mem
		cost_figures() {
			return $bog_bazabench_digest.cost( this.lines_of( this.file() ), this.scenarios() )
		}

		scene_count() {
			return this.sections().length + ( this.cost_figures().length ? 1 : 0 )
		}

		versus_chosen() {
			return this.$.$mol_state_arg.value( 'versus' ) !== null
		}

		blocks() {
			return [
				this.Brief(),
				... this.versus_meta() && this.versus_chosen() ? [ this.Compare() ] : [],
				... Array.from( { length: this.scene_count() }, ( _, index )=> this.Scene( index ) ),
				this.About(),
			]
		}

		about_blocks() {
			return [
				this.Info(),
				... this.runs().length > 1 ? [ this.Versus_field() ] : [],
				... this.versus_meta() && !this.versus_chosen() ? [ this.Compare() ] : [],
			]
		}

		@ $mol_mem
		versus_sections() {
			const other = this.versus_meta()
			if( !other ) return []
			return $bog_bazabench_digest.split( this.lines_of( String( other.file ) ), ( other.scenarios ?? [] ) as string[] )
		}

		brief_text() {
			return $bog_bazabench_digest.summary( this.sections(), this.versus_sections() ).map( note => '- ' + note ).join( '\n' )
		}

		@ $mol_mem
		key_figures() {
			const title = ( this.meta() as Line ).title
			return $bog_bazabench_digest.key( this.sections(), this.versus_sections(),
				title ? `с ${ title }` : this.this_run(),
				title ? `до ${ title }` : $bog_bazabench_digest.day( this.versus_meta()?.stamp ),
			)
		}

		brief_blocks() {
			return [
				this.Brief_text(),
				... this.key_figures().map( ( _, index )=> this.Key( index ) ),
			]
		}

		key_figure( index: number ) {
			return this.key_figures()[ index ]
		}

		scene_scenario( index: number ) {
			return this.sections()[ index ]?.scenario ?? 'cost'
		}

		scene_lines( index: number ) {
			return this.sections()[ index ]?.lines ?? this.lines_of( this.file() ).filter( line => line.phase === 'stats' )
		}

		@ $mol_mem_key
		scene_facts( index: number ) {
			const section = this.sections()[ index ]
			return section ? $bog_bazabench_digest.facts( section ) : []
		}

		@ $mol_mem_key
		scene_figures( index: number ) {
			const section = this.sections()[ index ]
			const shown = this.key_figures().length ? [ $bog_bazabench_digest.capacity_title ] : []
			return section ? $bog_bazabench_digest.figures( section ).filter( one => !shown.includes( one.title ) ) : this.cost_figures()
		}

		versus( next?: string ) {
			return this.$.$mol_state_arg.value( 'versus', next ) ?? String( ( this.meta() as Line ).versus ?? '' )
		}

		versus_options() {
			return Object.fromEntries([
				[ '', this.no_versus() ],
				... ( this.runs() as Line[] )
					.filter( run => run.file !== this.file() )
					.map( run => [ String( run.file ), full( run ) ] ),
			])
		}

		versus_meta() {
			const file = this.versus()
			if( !file || file === this.file() ) return null
			return ( this.runs() as Line[] ).find( run => run.file === file ) ?? null
		}

		compare_title() {
			return `${ this.compare_prefix() } ${ label( this.versus_meta() ?? {} ) }`
		}

		@ $mol_mem
		compare_metrics() {
			const other_meta = this.versus_meta()
			if( !other_meta ) return null
			return {
				mine: $bog_bazabench_digest.metrics( this.lines_of( this.file() ), this.scenarios() ),
				other: $bog_bazabench_digest.metrics( this.lines_of( String( other_meta.file ) ), ( other_meta.scenarios ?? [] ) as string[] ),
			}
		}

		@ $mol_mem
		compare_figure() {
			const both = this.compare_metrics()
			return ( both && $bog_bazabench_digest.versus( both.mine, both.other ) ) ?? {}
		}

		compare_blocks() {
			return [
				... 'title' in this.compare_figure() ? [ this.Compare_figure() ] : [],
				this.Compare_table(),
			]
		}

		@ $mol_mem
		compare_records() {
			const both = this.compare_metrics()
			if( !both ) return {}
			const { mine, other } = both
			const keys = [ ... new Set([ ... mine, ... other ].map( metric => metric.key )) ]
			return Object.fromEntries( keys.map( key => {
				const a = mine.find( metric => metric.key === key )
				const b = other.find( metric => metric.key === key )
				const show = ( metric?: typeof a )=> metric ? `${ Math.round( metric.value * 10 ) / 10 } ${ metric.unit }` : '—'
				return [ key, {
					[ this.col_metric() ]: ( a ?? b )!.title,
					[ this.col_this() ]: show( a ),
					[ this.col_other() ]: show( b ),
					[ this.col_diff() ]: a ? $bog_bazabench_digest.diff( a, b ) : '',
				} ]
			} ) )
		}

		compare_cols() {
			return [ this.col_metric(), this.col_this(), this.col_other(), this.col_diff() ]
		}

		info() {
			const meta = this.meta() as Line
			const machine = ( meta.machine ?? {} ) as Line
			return {
				'Версия Базы': String( meta.version ?? '' ),
				'Время': String( meta.stamp ?? '' ),
				'Место': String( meta.place ?? '' ),
				'Мастера': ( ( meta.masters ?? [] ) as string[] ).join( ', ' ),
				'Аргументы': [ meta.args ?? [] ].flat().join( '; ' ).replace( /,/g, ', ' ),
				'Машина': `${ machine.cpu ?? '' }, ${ machine.cores ?? '' } ядер, ${ machine.memory ?? '' } ГБ, ${ machine.platform ?? '' }, node ${ machine.node ?? '' }`,
				... meta.note ? { 'Примечание': String( meta.note ) } : {},
			} as Record< string, string >
		}

		info_rows() {
			return Object.keys( this.info() ).map( key => this.Info_row( key ) )
		}

		info_title( key: string ) {
			return key
		}

		info_value( key: string ) {
			return this.info()[ key ]
		}

	}

}
