import ErrorScreen from "../components/ErrorScreen";

// ================= CUSTOM 404 PAGE =================

export default function NotFound() {

  return (

    <ErrorScreen

      title="Page Not Found"

      message="The page you are looking for does not exist or may have been moved."

      statusCode={404}

      fullScreen={true}

      backUrl="/"

      backLabel="Go to Home"

    />

  );

}