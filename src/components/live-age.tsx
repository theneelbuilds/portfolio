
"use client";

import { useEffect, useState } from "react";

export function LiveAge() {
  const [age, setAge] = useState<string>("");

  useEffect(() => {
    const birthDate = new Date(2003, 8, 3, 19, 0, 0);

    const updateAge = () => {
      const millisecondsPerYear =
        365.2425 * 24 * 60 * 60 * 1000;

      const years =
        (Date.now() - birthDate.getTime()) /
        millisecondsPerYear;

      setAge(years.toFixed(9));
    };

    updateAge();

    const interval = setInterval(updateAge, 100);

    return () => clearInterval(interval);
  }, []);

  return <span className="text-base">Been here for {age || "..."} years.</span>;
}
