import axios from "axios";

export const api = axios.create({
    baseURL: "https://globoo-manager-backend-0bb233b58216.herokuapp.com/"    
});