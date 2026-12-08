namespace $.$$ {

	export class $bog_bazabench_figure extends $.$bog_bazabench_figure {

		shape() {
			return this.figure() as $bog_bazabench_digest_figure
		}

		figure_title() {
			return [ this.shape().title, this.shape().unit ].filter( Boolean ).join( ', ' )
		}

		note() {
			return this.shape().note
		}

		labels() {
			return this.shape().labels
		}

		graphs() {
			return [
				this.Zero(),
				... this.shape().series.map( ( one, index )=> {
					if( one.type === 'bar' ) return this.Bar( index )
					if( one.type === 'limit' ) return this.Limit( index )
					return this.Line( index )
				} ),
				this.Vert(),
				this.Hor(),
			]
		}

		series_title( index: number ) {
			return this.shape().series[ index ].title
		}

		series_y( index: number ) {
			return this.shape().series[ index ].values
		}

		series_x( index: number ) {
			const series = this.shape().series
			const one = series[ index ]
			const total = series.filter( item => item.type === 'bar' ).length
			const place = series.slice( 0, index ).filter( item => item.type === 'bar' ).length
			const shift = one.type === 'bar' ? ( place - ( total - 1 ) / 2 ) * 0.3 : 0
			return one.values.map( ( _, x )=> x + shift )
		}

	}

}
