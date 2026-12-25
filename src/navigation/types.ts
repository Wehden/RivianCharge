import { ChargerStation, Coordinates, RouteInfo } from "../types";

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
  Navigation: {
    destination: Coordinates;
    destinationLabel?: string;
    /** Planned route to follow; omit to route from the user's position. */
    route?: RouteInfo;
    /** Charging stops along the route, shown and announced during navigation. */
    stops?: ChargerStation[];
  };
};
