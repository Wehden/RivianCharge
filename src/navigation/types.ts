import { ChargerStation, Coordinates, RouteInfo, TripSummaryData } from "../types";

export type RootTabParamList = {
  Map: undefined;
  Trip: undefined;
  Chargers: undefined;
  Favorites: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  ChargerDetail: { station: ChargerStation };
  /** `fromHistory` makes the summary's button go back instead of to the tabs. */
  TripSummary: TripSummaryData & { fromHistory?: boolean };
  TripHistory: undefined;
  About: undefined;
  Navigation: {
    destination: Coordinates;
    destinationLabel?: string;
    /** Planned route to follow; omit to route from the user's position. */
    route?: RouteInfo;
    /** Charging stops along the route, shown and announced during navigation. */
    stops?: ChargerStation[];
  };
};
