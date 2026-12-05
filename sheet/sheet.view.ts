namespace $.$$ {

	type Line = Record< string, unknown >

	function label( meta: Line ) {
		const stamp = String( meta.stamp ?? '' ).replace( 'T', ' ' ).slice( 0, 16 )
		return [ meta.place, meta.version, stamp ].filter( Boolean ).join( ' · ' )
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

		blocks() {
			return [
				this.Info(),
				... this.runs().length > 1 ? [ this.Versus_field() ] : [],
				this.Brief(),
				... this.versus_meta() ? [ this.Compare() ] : [],
				... this.sections().map( ( _, index )=> this.Scene( index ) ),
			]
		}

		brief_text() {
			return this.sections().flatMap( section => $bog_bazabench_digest.brief( section ) ).map( note => '- ' + note ).join( '\n' )
		}

		scene_scenario( index: number ) {
			return this.sections()[ index ].scenario
		}

		scene_lines( index: number ) {
			return this.sections()[ index ].lines
		}

		scene_notes( index: number ) {
			return $bog_bazabench_digest.detail( this.sections()[ index ] )
		}

		versus( next?: string ) {
			return this.$.$mol_state_arg.value( 'versus', next ) ?? ''
		}

		versus_options() {
			return Object.fromEntries([
				[ '', this.no_versus() ],
				... ( this.runs() as Line[] )
					.filter( run => run.file !== this.file() )
					.map( run => [ String( run.file ), label( run ) ] ),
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
		compare_records() {
			const other_meta = this.versus_meta()
			if( !other_meta ) return {}
			const mine = $bog_bazabench_digest.metrics( this.lines_of( this.file() ), this.scenarios() )
			const other = $bog_bazabench_digest.metrics( this.lines_of( String( other_meta.file ) ), ( other_meta.scenarios ?? [] ) as string[] )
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
