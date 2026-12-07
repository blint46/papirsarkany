import type { Metadata } from "next";
import type { FC } from "react";
import Card from "~/components/card";
import Heading from "~/components/heading";

export const metadata: Metadata = {
  title: "Adatkezelési tájékoztató",
  description: "A papirsarkany.hu adatkezelési tájékoztatója.",
};

const PrivacyNoticePage: FC = () => {
  return (
    <div className="container py-8 md:py-16">
      <Card className="prose prose-slate lg:prose-lg mx-auto max-w-[120ch] p-8">
        <Heading as="h1" size={3} className="text-center font-bold">
          Adatkezelési tájékoztató
        </Heading>
        <p>
          Az online kártyás fizetést a Stripe, a számlázást a Számlázz.hu
          szolgáltató bevonásával végezzük. A rendeléshez megadott személyes
          adatokat a rendelés teljesítésére, számlázásra és kapcsolattartásra
          használjuk.
        </p>
        <p>
          A végleges jogi szöveget közzététel előtt kell megírni és ellenőrizni.
        </p>
      </Card>
    </div>
  );
};

export default PrivacyNoticePage;
