import dynamic from "next/dynamic";
import LoadingSpinner from "../../components/LoadingSpinner";

const MergedCountriesTrioMapWrapper = dynamic(() => import("./MergedCountriesTrioMap"), {
  loading: () => <LoadingSpinner />,
  ssr: false,
});

export default MergedCountriesTrioMapWrapper;
