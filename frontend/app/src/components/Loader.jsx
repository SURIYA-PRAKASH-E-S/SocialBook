// import { CirclesWithBar } from 'react-loader-spinner'
import {Spinner} from 'react-bootstrap'

function Loader() {
    return (
        // <CirclesWithBar
        //     height="100"
        //     width="100"
        //     color="#4fa94d"
        //     outerCircleColor="#4fa94d"
        //     innerCircleColor="#4fa94d"
        //     barColor="#4fa94d"
        //     ariaLabel="circles-with-bar-loading"
        //     wrapperStyle={{}}
        //     wrapperClass=""
        //     visible={true}
        // />

   <Spinner animation="border" role="status">
      <span className="visually-hidden">Loading...</span>
    </Spinner>
    )
}

export default Loader
